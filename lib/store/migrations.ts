import { v4 as uuidv4 } from "uuid";

export const BRIEF_STORAGE_VERSION = 1;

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

export function migrateBriefState(state: unknown, version: number): unknown {
  switch (version) {
    case 0:
      return migrateV0ToV1(state);

    case BRIEF_STORAGE_VERSION:
      return state;

    default:
      throw new Error(`Неподдерживаемая версия черновика: ${version}`);
  }
}
