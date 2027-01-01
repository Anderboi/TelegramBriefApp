import { InteriorSchema } from "./brief-interior.ts";
import { engineeringSystemKeys } from "./engineering-options.ts";
import { migrateLegacyStep } from "./brief-step-migration.ts";
import { ObjectDraftSchema } from "./brief-object.ts";
import { ResidentsDraftSchema } from "./brief-lifestyle.ts";
import { z } from "zod";
import {
  CommonDataSchema,
  ResidentsSchema,
  PremisesSchema,
  DemolitionSchema,
  ConstructionInfoSchema,
  FinishPreferencesSchema,
  EquipmentBlockSchema,
  RoomDetailsDraftSchema,
  EngineeringSystemsSchema,
  EngineeringNeedsSchema,
  RoomTypeEnum,
} from "./schemas.ts";
import type { NavigationState } from "./brief-navigation.ts";
import { emptyBriefData } from "./brief-entry.ts";

export const BRIEF_FILE_FORMAT = "21.11.brief";
export const BRIEF_FILE_VERSION = 9;
export const BRIEF_FILE_STORAGE_VERSION = 5;
export const MAX_BRIEF_FILE_BYTES = 2 * 1024 * 1024;

// Raw drafts may be incomplete or fail business validation (email, area,
// price, URL etc.), but the shape must still be safe to mount in RHF.
const text = z.string();
const number = z.number().finite();
const uuid = z.string().uuid();
const ref = z.union([uuid, z.string().startsWith("unresolved:")]);
const refs = z.array(ref);
const rawCommon = ObjectDraftSchema;
const rawResidents = ResidentsDraftSchema;
const rawItem = z.object({
  id: text.min(1), name: text, room_id: ref,
  url: text.optional(), price: number.optional(),
  manufacturer: text.optional(), description: text.optional(),
  quantity: number.optional(), category: text.optional(),
  isCustom: z.boolean().optional(),
}).strict();
const rawPremises = z.object({
  rooms: z.array(z.object({
    roomId: uuid, name: text, order: number,
    area: number.optional(), type: RoomTypeEnum.optional(),
    equipment: z.array(rawItem).optional(),
  }).strict()),
}).strict();
const rawEquipment = z.object({
  rooms: z.array(z.object({
    room_id: ref, room_name: text, equipment: z.array(rawItem),
    details: RoomDetailsDraftSchema.optional(),
  }).strict()),
}).strict();
const finishItems = z.array(z.object({
  type: text, material: text, rooms: refs,
}).strict());
const rawConstruction = z.object({
  floor: finishItems, ceiling: finishItems, walls: finishItems,
  preferences: FinishPreferencesSchema.optional(),
}).strict();
const systemItems = z.array(z.object({
  id: number, system: text, rooms: refs,
}).strict()).optional();
const rawEngineering = z.object({
  needs: EngineeringNeedsSchema.optional(),
  heatingSystem: systemItems, warmFloorRooms: systemItems,
  conditioningSystem: systemItems, purificationSystem: systemItems,
  electricSystem: systemItems,
}).strict();
const rawDemolition = DemolitionSchema.strict();
const rawSections = {
  commonData: rawCommon,
  residentsData: rawResidents,
  premisesData: rawPremises,
  interiorData: InteriorSchema,
  demolitionData: rawDemolition,
  constructionData: rawConstruction,
  equipmentData: rawEquipment,
  engineeringData: rawEngineering,
};
const editorSchema = z.discriminatedUnion("section", [
  z.object({ section: z.literal("constructionData"), value: z.object({
    category: z.enum(["floor", "ceiling", "walls"]),
    index: z.number().int().min(-1), type: text, material: text,
    rooms: refs, isNew: z.boolean(),
  }).strict() }).strict(),
  z.object({ section: z.literal("engineeringData"), value: z.object({
    category: z.enum(["heatingSystem", "warmFloorRooms", "conditioningSystem", "purificationSystem", "electricSystem"]),
    id: number, system: text, rooms: refs, isNew: z.boolean(),
  }).strict() }).strict(),
  z.object({ section: z.literal("equipmentData"), value: z.object({
    roomId: ref, roomIndex: z.number().int().nonnegative(), id: text.min(1),
    name: text, category: text, quantity: number, manufacturer: text,
    url: text, price: z.union([number, z.literal("")]), description: text,
    isNew: z.boolean(),
  }).strict() }).strict(),
]);
const dataSchema = z.object({
  commonData: rawCommon.omit({ areaInput: true }).nullable(), residentsData: ResidentsSchema.nullable(),
  premisesData: rawPremises.nullable(), interiorData: InteriorSchema.nullable().default(null), demolitionData: rawDemolition.nullable(),
  constructionData: rawConstruction.nullable(), equipmentData: rawEquipment.nullable(),
  engineeringData: rawEngineering.nullable(),
  drafts: z.object(rawSections).partial().strict(),
  editorDraft: editorSchema.nullable(),
  lastStep: z.number().int().min(1).max(9).nullable(),
}).strict();
/** Validate the persisted shape after legacy migration, before merging into Zustand.
 * Do not confirm drafts or apply the portable file's business-validation rules.
 * Missing legacy fields start from empty defaults, never from a previous live brief. */
export function validateLocalSnapshot(snapshot: unknown) {
  if (typeof snapshot !== "object" || snapshot === null || Array.isArray(snapshot) || !Object.keys(snapshot).length) {
    throw new Error("Некорректная структура локального черновика");
  }
  const result = dataSchema.safeParse({ ...emptyBriefData(), ...snapshot });
  if (!result.success) throw new Error("Не удалось проверить структуру локального черновика");
  return result.data;
}

const envelopeSchema = z.object({
  format: z.literal(BRIEF_FILE_FORMAT),
  fileVersion: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5), z.literal(6), z.literal(7), z.literal(8), z.literal(BRIEF_FILE_VERSION)]),
  storageVersion: z.union([z.literal(4), z.literal(BRIEF_FILE_STORAGE_VERSION)]),
  exportedAt: z.string().datetime(),
  data: dataSchema,
}).strict();

export type BriefFileData = NavigationState & { lastStep: number | null };
export type BriefFile = {
  format: typeof BRIEF_FILE_FORMAT;
  fileVersion: typeof BRIEF_FILE_VERSION;
  storageVersion: typeof BRIEF_FILE_STORAGE_VERSION;
  exportedAt: string;
  data: BriefFileData;
};

export class BriefFileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "BriefFileError";
  }
}

function assertUnique(values: readonly (string | number)[]) {
  if (new Set(values).size !== values.length) {
    throw new BriefFileError("В файле есть повторяющиеся идентификаторы.");
  }
}

// Use the existing domain schemas for confirmed sections. Never use the
// parsed/coerced results to silently rewrite an imported answer.
function assertConfirmed(data: z.infer<typeof dataSchema>) {
  const checks = [
    data.commonData === null || CommonDataSchema.safeParse(data.commonData).success,
    data.residentsData === null || ResidentsSchema.safeParse(data.residentsData).success,
    data.premisesData === null || PremisesSchema.safeParse(data.premisesData).success,
    data.demolitionData === null || DemolitionSchema.safeParse(data.demolitionData).success,
    data.constructionData === null || ConstructionInfoSchema.safeParse(data.constructionData).success,
    data.equipmentData === null || EquipmentBlockSchema.safeParse(data.equipmentData).success,
    data.engineeringData === null || EngineeringSystemsSchema.safeParse(data.engineeringData).success,
  ];
  if (checks.some((ok) => !ok)) {
    throw new BriefFileError("Подтверждённый раздел содержит некорректные данные. Проверьте ответы в исходном приложении.");
  }
}

function assertRelationships(data: z.infer<typeof dataSchema>) {
  for (const premises of [data.premisesData, data.drafts.premisesData]) {
    if (!premises) continue;
    assertUnique(premises.rooms.map((room) => room.roomId));
    for (const room of premises.rooms) {
      if (!room.equipment) continue;
      assertUnique(room.equipment.map((item) => item.id));
      if (room.equipment.some((item) => item.room_id !== room.roomId)) {
        throw new BriefFileError("Обнаружена неверная связь предмета с помещением.");
      }
    }
  }
  for (const equipment of [data.equipmentData, data.drafts.equipmentData]) {
    if (!equipment) continue;
    assertUnique(equipment.rooms.map((room) => room.room_id));
    for (const room of equipment.rooms) {
      assertUnique(room.equipment.map((item) => item.id));
      if (room.equipment.some((item) => item.room_id !== room.room_id)) {
        throw new BriefFileError("Обнаружена неверная связь предмета с помещением.");
      }
    }
  }
  for (const engineering of [data.engineeringData, data.drafts.engineeringData]) {
    if (!engineering) continue;
    for (const key of engineeringSystemKeys) {
      assertUnique((engineering[key] ?? []).map((item) => item.id));
    }
  }
  // Unresolved references and deleted-room UUIDs deliberately survive export.
  // An editor, however, must have a valid target in its effective form.
  const editor = data.editorDraft;
  if (!editor) return;
  let targetExists = false;
  if (editor.section === "constructionData") {
    const v = editor.value;
    const items = (data.drafts.constructionData ?? data.constructionData)?.[v.category] ?? [];
    targetExists = v.isNew ? v.index === -1 : v.index >= 0 && v.index < items.length;
  } else if (editor.section === "engineeringData") {
    const v = editor.value;
    const items = (data.drafts.engineeringData ?? data.engineeringData)?.[v.category] ?? [];
    const exists = items.some((item) => item.id === v.id);
    targetExists = v.isNew ? !exists : exists;
  } else {
    const v = editor.value;
    const groups = (data.drafts.equipmentData ?? data.equipmentData)?.rooms ?? [];
    const group = groups.find((room) => room.room_id === v.roomId);
    const active = data.premisesData?.rooms.some((room) => room.roomId === v.roomId) ?? false;
    const exists = group?.equipment.some((item) => item.id === v.id) ?? false;
    targetExists = Boolean(group || active) && (v.isNew ? !exists : exists);
  }
  if (!targetExists) throw new BriefFileError("Не удалось найти объект открытого редактора. Завершите его в исходном приложении.");
}

function validate(value: unknown): BriefFile {
  const result = envelopeSchema.safeParse(value);
  if (!result.success) {
    throw new BriefFileError("Неизвестная версия или повреждённая структура файла Brief.");
  }
  assertConfirmed(result.data.data);
  assertRelationships(result.data.data);
  const file = result.data;
  if (file.fileVersion < 5 ? file.storageVersion !== 4 : file.storageVersion !== 5) {
    throw new BriefFileError("Версии файла и хранилища не соответствуют друг другу.");
  }
  if (file.fileVersion < 5 && file.data.lastStep !== null && file.data.lastStep > 8) {
    throw new BriefFileError("Некорректный номер раздела в старом файле.");
  }
  const lastStep = file.fileVersion < 5
    ? migrateLegacyStep(file.data.lastStep, file.fileVersion < 4 ? "beforeInterior" : "combined", file.data.demolitionData == null || file.data.drafts.demolitionData !== undefined)
    : file.data.lastStep;
  return { ...file, fileVersion: BRIEF_FILE_VERSION, storageVersion: BRIEF_FILE_STORAGE_VERSION, data: { ...file.data, lastStep } };
}

function assertSize(json: string) {
  if (new TextEncoder().encode(json).byteLength > MAX_BRIEF_FILE_BYTES) {
    throw new BriefFileError("Размер файла Brief превышает 2 МБ.");
  }
}

/** Whitelist persisted data explicitly; store methods and transient state never travel. */
export function createBriefFile(state: BriefFileData, now = new Date()): string {
  const data: BriefFileData = {
    commonData: state.commonData, residentsData: state.residentsData,
    premisesData: state.premisesData, interiorData: state.interiorData ?? null, demolitionData: state.demolitionData,
    constructionData: state.constructionData, equipmentData: state.equipmentData,
    engineeringData: state.engineeringData, drafts: state.drafts,
    editorDraft: state.editorDraft, lastStep: state.lastStep,
  };
  const file = validate({
    format: BRIEF_FILE_FORMAT, fileVersion: BRIEF_FILE_VERSION,
    storageVersion: BRIEF_FILE_STORAGE_VERSION, exportedAt: now.toISOString(), data,
  });
  const json = JSON.stringify(file, null, 2);
  assertSize(json);
  return json;
}

/** Read and validate only. No writes, migrations, network or storage access. */
export function parseBriefFile(json: string): BriefFile {
  assertSize(json);
  let parsed: unknown;
  try {
    parsed = JSON.parse(json, (key, value: unknown) => {
      // Reject prototype-related keys explicitly, including nested objects.
      if (key === "__proto__" || key === "constructor" || key === "prototype") {
        throw new BriefFileError("Недопустимая структура файла Brief.");
      }
      return value;
    });
  } catch (error) {
    if (error instanceof BriefFileError) throw error;
    throw new BriefFileError("Файл не является корректным JSON.");
  }
  return validate(parsed);
}
