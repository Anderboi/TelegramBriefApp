import { v4 as uuidv4, validate as isUuid } from "uuid";
import { migrateLegacyRoomLinks, type RoomLinkedData } from "../room-links.ts";

import { migrateLegacyStep } from "../brief-step-migration.ts";

export const BRIEF_STORAGE_VERSION = 5;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function migrateV0ToV1(state: unknown): unknown {
  if (!isRecord(state)) {
    throw new Error("Некорректный формат черновика");
  }

  const premises = state.premisesData;

  if (premises === null || premises === undefined) {
    return state;
  }

  if (!isRecord(premises) || !Array.isArray(premises.rooms)) {
    throw new Error("Некорректный формат списка помещений");
  }

  return {
    ...state,
    premisesData: {
      ...premises,
      rooms: premises.rooms.map((room: unknown) => {
        if (!isRecord(room)) {
          throw new Error("Некорректный формат помещения");
        }

        return {
          ...room,
          roomId: uuidv4(),
        };
      }),
    },
  };
}

/** Validate the legacy reference-bearing fields before converting them.
 * Missing sections in earlier drafts are treated as unfilled; user values are not stripped.
 */
function migrateV1ToV2(value: unknown): unknown {
  if (!isRecord(value)) throw new Error("Некорректный формат черновика");

  const state = {
    ...value,
    premisesData: value.premisesData ?? null,
    constructionData: value.constructionData ?? null,
    equipmentData: value.equipmentData ?? null,
    engineeringData: value.engineeringData ?? null,
  };

  const fail = () => { throw new Error("Некорректные связи помещений в черновике"); };
  const isEquipment = (item: unknown): boolean =>
    isRecord(item) && typeof item.id === "string" &&
    typeof item.name === "string" && typeof item.room_id === "string";
  const isRefItem = (item: unknown): boolean =>
    isRecord(item) && Array.isArray(item.rooms) &&
    item.rooms.every((ref: unknown) => typeof ref === "string");

  const premises = state.premisesData;
  if (premises !== null) {
    if (!isRecord(premises) || !Array.isArray(premises.rooms)) throw new Error("Некорректный список помещений");
    const ids = new Set<string>();
    for (const room of premises.rooms) {
      if (!isRecord(room) || typeof room.roomId !== "string" || !isUuid(room.roomId) ||
          ids.has(room.roomId) || typeof room.name !== "string" ||
          typeof room.order !== "number" || !Number.isFinite(room.order) ||
          (room.equipment !== undefined && (!Array.isArray(room.equipment) || !room.equipment.every(isEquipment)))) {
        throw new Error("Некорректное помещение");
      }
      ids.add(room.roomId);
    }
  }

  const construction = state.constructionData;
  if (construction !== null) {
    if (!isRecord(construction)) throw new Error("Некорректный раздел отделки");
    // JSON serializes optional array entries as null. They carry no answers.
    const normalized = { ...construction };
    for (const key of ["floor", "ceiling", "walls"]) {
      const items = construction[key] ?? [];
      if (!Array.isArray(items)) throw new Error("Некорректный список отделки");
      const entries = items.filter((item: unknown) => item != null);
      if (!entries.every(isRefItem)) fail();
      normalized[key] = entries;
    }
    state.constructionData = normalized;
  }

  const equipment = state.equipmentData;
  if (equipment !== null) {
    if (!isRecord(equipment) || !Array.isArray(equipment.rooms)) throw new Error("Некорректный раздел наполнения");
    for (const group of equipment.rooms) {
      if (!isRecord(group) || typeof group.room_id !== "string" ||
          typeof group.room_name !== "string" || !Array.isArray(group.equipment) ||
          !group.equipment.every(isEquipment)) fail();
    }
  }

  const engineering = state.engineeringData;
  if (engineering !== null) {
    if (!isRecord(engineering)) throw new Error("Некорректный раздел инженерии");
    for (const key of ["heatingSystem", "warmFloorRooms", "conditioningSystem", "purificationSystem", "electricSystem"]) {
      const items = engineering[key];
      if (items !== undefined && (!Array.isArray(items) || !items.every(isRefItem))) fail();
    }
  }

  // The fields consumed by the conversion have been checked above.
  // Full validation of arbitrary imported files belongs to FOUNDATION-04.
  return migrateLegacyRoomLinks(state as RoomLinkedData);
}

function migrateV2ToV3(state: unknown): unknown {
  if (!isRecord(state)) throw new Error("Некорректный формат черновика");
  return { ...state, drafts: {} };
}

function migrateV3ToV4(state: unknown): unknown {
  if (!isRecord(state)) throw new Error("Некорректный формат черновика");
  return { ...state, editorDraft: null };
}

function migrateV4ToV5(state: unknown, beforeInterior: boolean): unknown {
  if (!isRecord(state)) throw new Error("Некорректный формат черновика");
  // No response is changed; only the saved navigation index is translated.
  if (!Object.hasOwn(state, "lastStep")) return state;
  const pending = state.demolitionData == null || (isRecord(state.drafts) && state.drafts.demolitionData !== undefined);
  const oldStep = typeof state.lastStep === "number" ? state.lastStep : null;
  return { ...state, lastStep: migrateLegacyStep(oldStep, beforeInterior ? "beforeInterior" : "combined", pending) };
}

export function migrateBriefState(state: unknown, version: number): unknown {
  switch (version) {
    case 0:
      return migrateV4ToV5(migrateV3ToV4(migrateV2ToV3(migrateV1ToV2(migrateV0ToV1(state)))), true);
    case 1:
      return migrateV4ToV5(migrateV3ToV4(migrateV2ToV3(migrateV1ToV2(state))), true);
    case 2:
      return migrateV4ToV5(migrateV3ToV4(migrateV2ToV3(state)), true);
    case 3:
      return migrateV4ToV5(migrateV3ToV4(state), true);
    case 4:
      return migrateV4ToV5(state, isRecord(state) && !Object.hasOwn(state, "interiorData"));
    case BRIEF_STORAGE_VERSION:
      return state;
    default:
      throw new Error(`Неподдерживаемая версия черновика: ${version}`);
  }
}
