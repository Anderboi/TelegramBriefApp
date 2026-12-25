import type { Premise, RoomType } from "./schemas.ts";

export const roomGroups = [
  { id: "living", label: "Жилые", names: ["Гостиная", "Спальня", "Детская", "Кабинет", "Кухня-гостиная", "Столовая"] },
  { id: "wet", label: "Кухня и санузлы", names: ["Кухня", "Ванная комната", "Санузел", "Душевая", "Гостевой санузел"] },
  { id: "utility", label: "Хранение и быт", names: ["Прихожая", "Гардеробная", "Кладовая", "Постирочная", "Коридор"] },
  { id: "other", label: "Дополнительные", names: ["Балкон", "Лоджия", "Терраса", "Котельная", "Гостевая спальня", "Мастерская"] },
] as const;

export const roomTemplates = [
  { id: "studio", label: "Студия", names: ["Прихожая", "Кухня-гостиная", "Санузел"] },
  { id: "oneBedroom", label: "Квартира с одной спальней", names: ["Прихожая", "Кухня-гостиная", "Спальня", "Ванная комната"] },
  { id: "twoBedrooms", label: "Квартира с двумя спальнями", names: ["Прихожая", "Кухня-гостиная", "Спальня", "Спальня", "Ванная комната"] },
] as const;

export function roomNameKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("ru-RU");
}

export function countRooms(rooms: readonly Pick<Premise, "name">[], name: string): number {
  const key = roomNameKey(name);
  return rooms.filter(room => roomNameKey(room.name) === key).length;
}

export function detectRoomType(name: string): RoomType | undefined {
  const key = roomNameKey(name);
  // Leave mixed-use classification unset; equipment templates are handled separately.
  if (key.includes("кухн") && key.includes("гостин")) return undefined;
  if (/котельн|электрощит|венткамер/.test(key)) return "technical";
  if (/гардероб|кладов|постир|прачеч/.test(key)) return "utility";
  if (/кухн|ванн|санузел|с\/у|туалет|душ/.test(key)) return "wet";
  if (/спальн|гостин|кабинет|детск|столов/.test(key) || key === "зал") return "living";
  return undefined;
}

export function missingTemplateNames(rooms: readonly Pick<Premise, "name">[], names: readonly string[]): string[] {
  const remaining = new Map<string, number>();
  for (const room of rooms) {
    const key = roomNameKey(room.name);
    if (key) remaining.set(key, (remaining.get(key) ?? 0) + 1);
  }
  return names.filter(name => {
    const key = roomNameKey(name);
    if (!key) return false;
    const available = remaining.get(key) ?? 0;
    if (available > 0) { remaining.set(key, available - 1); return false; }
    return true;
  });
}

/** Reuse only an empty placeholder. Never replace or merge a named room. */
export function planRoomAdditions(
  rooms: readonly Premise[], names: readonly string[], makeId: () => string, missingOnly = false, protectedIds: readonly string[] = [],
): { fills: { index: number; room: Premise }[]; appends: Premise[] } {
  const wanted = (missingOnly ? missingTemplateNames(rooms, names) : names).map(name => name.trim()).filter(Boolean);
  const blanks = rooms.flatMap((room, index) => !protectedIds.includes(room.roomId) && !room.name.trim() && room.area === undefined && !room.equipment?.length ? [index] : []);
  const fills: { index: number; room: Premise }[] = [];
  const appends: Premise[] = [];
  for (const name of wanted) {
    const index = blanks.shift();
    if (index !== undefined) {
      fills.push({ index, room: { ...rooms[index], name, type: detectRoomType(name) } });
    } else {
      appends.push({ roomId: makeId(), name, order: rooms.length + appends.length + 1, type: detectRoomType(name) });
    }
  }
  return { fills, appends };
}

/** Starter templates are offered only before a room has been named.
 * A lone unconfirmed, metadata-free placeholder can be reused.
 * A cleared confirmed room must never be mistaken for a new placeholder.
 */
export function canUseStarterTemplate(rooms: readonly Premise[], protectedIds: readonly string[] = []): boolean {
  if (rooms.length === 0) return true;
  if (rooms.length !== 1) return false;
  const room = rooms[0];
  return !room.name.trim() && !protectedIds.includes(room.roomId) &&
    room.area === undefined && room.type === undefined && !room.equipment?.length;
}
