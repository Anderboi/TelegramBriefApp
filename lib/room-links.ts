import { v4 as uuidv4 } from "uuid";
import { hasRoomDetails } from "./room-details.ts";
import type {
  ConstructionFormValues,
  EngineeringSystemsType,
  Equipment,
  EquipmentBlockFormValues,
  Premise,
  PremisesFormValues,
} from "@/lib/schemas";

export type RoomLinkedData = {
  premisesData: PremisesFormValues | null;
  constructionData: ConstructionFormValues | null;
  equipmentData: EquipmentBlockFormValues | null;
  engineeringData: EngineeringSystemsType | null;
};

type EquipmentRoom = EquipmentBlockFormValues["rooms"][number];
const UNRESOLVED_PREFIX = "unresolved:";

/** The prefix cannot collide with a valid room UUID. Keep original labels. */
export function unresolvedRoomRef(label: string): string {
  return `${UNRESOLVED_PREFIX}${label}`;
}

export function isUnresolvedRoomRef(ref: string): boolean {
  return ref.startsWith(UNRESOLVED_PREFIX);
}

export function roomLabel(room: Pick<Premise, "name" | "order">): string {
  return `${room.order}. ${room.name}`;
}

export function formatRoomReference(
  ref: string,
  rooms: readonly Premise[],
): string {
  const room = rooms.find((item) => item.roomId === ref);
  if (room) return roomLabel(room);
  const label = isUnresolvedRoomRef(ref)
    ? ref.slice(UNRESOLVED_PREFIX.length)
    : ref;
  return `Требуется уточнить: ${label || "помещение не указано"}`;
}

/** Legacy finish/engineering selections were room names, not array indices. */
export function resolveLegacyRoomReference(
  name: string,
  rooms: readonly Premise[],
): string {
  const matches = rooms.filter((room) => room.name === name);
  return matches.length === 1
    ? matches[0].roomId
    : unresolvedRoomRef(name);
}

function remapConstruction(
  data: ConstructionFormValues | null,
  resolve: (ref: string) => string,
): ConstructionFormValues | null {
  if (!data) return null;
  return {
    ...data,
    floor: data.floor.map((item) => item && ({ ...item, rooms: item.rooms.map(resolve) })),
    ceiling: data.ceiling.map((item) => item && ({ ...item, rooms: item.rooms.map(resolve) })),
    walls: data.walls.map((item) => item && ({ ...item, rooms: item.rooms.map(resolve) })),
  };
}

function remapEngineering(
  data: EngineeringSystemsType | null,
  resolve: (ref: string) => string,
): EngineeringSystemsType | null {
  if (!data) return null;
  const remap = (items: EngineeringSystemsType["heatingSystem"]) =>
    items?.map((item) => ({ ...item, rooms: item.rooms.map(resolve) }));
  return {
    ...data,
    ...(data.heatingSystem !== undefined && { heatingSystem: remap(data.heatingSystem) }),
    ...(data.warmFloorRooms !== undefined && { warmFloorRooms: remap(data.warmFloorRooms) }),
    ...(data.conditioningSystem !== undefined && { conditioningSystem: remap(data.conditioningSystem) }),
    ...(data.purificationSystem !== undefined && { purificationSystem: remap(data.purificationSystem) }),
    ...(data.electricSystem !== undefined && { electricSystem: remap(data.electricSystem) }),
  };
}

function bindEquipment(items: readonly Equipment[], roomId: string): Equipment[] {
  const usedIds = new Set<string>();
  return items.map((item) => {
    let id = item.id;
    while (usedIds.has(id)) id = uuidv4();
    usedIds.add(id);
    return { ...item, id, room_id: roomId };
  });
}

/** Active rooms follow the current list; orphaned items and wishes survive. */
export function syncEquipmentRooms(
  data: EquipmentBlockFormValues | null,
  rooms: readonly Premise[],
): EquipmentBlockFormValues {
  const groups = data?.rooms ?? [];
  const activeIds = new Set(rooms.map((room) => room.roomId));
  const activeGroups = rooms.map((room) => {
    const matched = groups.filter((group) => group.room_id === room.roomId);
    const details = matched.find(group => group.details !== undefined)?.details;
    return {
      room_id: room.roomId,
      room_name: room.name,
      equipment: bindEquipment(matched.flatMap(group => group.equipment), room.roomId),
      ...(details !== undefined && { details }),
    };
  });
  const orphanGroups = groups
    .filter((group) => !activeIds.has(group.room_id) && (group.equipment.length > 0 || hasRoomDetails(group.details)))
    .map((group) => ({ ...group, equipment: bindEquipment(group.equipment, group.room_id) }));
  return { rooms: [...activeGroups, ...orphanGroups] };
}

/** Index and name must both agree; duplicate names/IDs are ambiguous. */
function migrateLegacyEquipment(
  data: EquipmentBlockFormValues | null,
  rooms: readonly Premise[],
): EquipmentBlockFormValues | null {
  if (!data) return null;
  const groups = data.rooms.map((group) => {
    const match = /^room-(0|[1-9]\d*)$/.exec(group.room_id);
    const index = match ? Number(match[1]) : -1;
    const candidate = rooms[index];
    const uniqueName = rooms.filter((room) => room.name === group.room_name).length === 1;
    const uniqueGroup = data.rooms.filter((item) => item.room_id === group.room_id).length === 1;
    const roomId = candidate && candidate.name === group.room_name && uniqueName && uniqueGroup
      ? candidate.roomId
      : unresolvedRoomRef(`equipment:${uuidv4()}`);
    return { ...group, room_id: roomId, equipment: bindEquipment(group.equipment, roomId) };
  });
  return syncEquipmentRooms({ rooms: groups }, rooms);
}

/** Pure domain conversion for v1 data. Do not call twice on v2 data. */
export function migrateLegacyRoomLinks<T extends RoomLinkedData>(state: T) {
  const premisesData = state.premisesData
    ? {
        ...state.premisesData,
        rooms: state.premisesData.rooms.map((room) => ({
          ...room,
          ...(room.equipment !== undefined && {
            equipment: bindEquipment(room.equipment, room.roomId),
          }),
        })),
      }
    : null;
  const rooms = premisesData?.rooms ?? [];
  const resolve = (name: string) => resolveLegacyRoomReference(name, rooms);
  return {
    ...state,
    premisesData,
    constructionData: remapConstruction(state.constructionData, resolve),
    equipmentData: migrateLegacyEquipment(state.equipmentData, rooms),
    engineeringData: remapEngineering(state.engineeringData, resolve),
  };
}

/** Called after confirmed room edits. Removed references become explicit open questions. */
export function reconcileRoomLinks<T extends RoomLinkedData>(
  state: T,
  nextPremises: PremisesFormValues,
) {
  const previousRooms = state.premisesData?.rooms ?? [];
  const activeIds = new Set(nextPremises.rooms.map((room) => room.roomId));
  const resolve = (ref: string) => {
    if (activeIds.has(ref) || isUnresolvedRoomRef(ref)) return ref;
    const previous = previousRooms.find((room) => room.roomId === ref);
    return unresolvedRoomRef(previous ? `Удалено помещение ${roomLabel(previous)}` : ref);
  };
  // The current UI uses equipmentData, but the schema also permits embedded equipment.
  // Preserve any legacy embedded items when their parent room is removed.
  const embeddedOrphans: EquipmentRoom[] = previousRooms.flatMap((room) =>
    !activeIds.has(room.roomId) && room.equipment?.length
      ? [{ room_id: unresolvedRoomRef(`equipment:${uuidv4()}`), room_name: room.name, equipment: room.equipment }]
      : [],
  );
  const equipment = state.equipmentData || embeddedOrphans.length
    ? { rooms: [...(state.equipmentData?.rooms ?? []), ...embeddedOrphans] }
    : null;
  return {
    ...state,
    premisesData: nextPremises,
    constructionData: remapConstruction(state.constructionData, resolve),
    equipmentData: equipment ? syncEquipmentRooms(equipment, nextPremises.rooms) : null,
    engineeringData: remapEngineering(state.engineeringData, resolve),
  };
}

/** User explicitly assigns a whole orphaned equipment group to an active room. */
export function assignUnresolvedEquipment(
  data: EquipmentBlockFormValues,
  sourceId: string,
  targetId: string,
  rooms: readonly Premise[],
): EquipmentBlockFormValues {
  if (rooms.some((room) => room.roomId === sourceId)) {
    throw new Error("Исходное помещение уже существует");
  }
  if (!rooms.some((room) => room.roomId === targetId)) {
    throw new Error("Выбранное помещение не найдено");
  }
  if (data.rooms.filter((group) => group.room_id === sourceId).length !== 1) {
    throw new Error("Неоднозначная группа предметов");
  }
  const source = data.rooms.find(group => group.room_id === sourceId)!;
  // Reassign only items. The old room's wishes are not assigned to a different room automatically.
  const targetExists = data.rooms.some(group => group.room_id === targetId);
  const groups = data.rooms.flatMap(group => {
    if (group.room_id === sourceId) return hasRoomDetails(group.details) ? [{ ...group, equipment: [] }] : [];
    if (group.room_id === targetId) return [{ ...group, equipment: [...group.equipment, ...source.equipment] }];
    return [group];
  });
  if (!targetExists) groups.push({room_id: targetId, room_name: rooms.find(room => room.roomId === targetId)!.name, equipment: source.equipment});
  return syncEquipmentRooms({rooms: groups}, rooms);
}
