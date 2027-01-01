import type { RoomDetails } from './room-details.ts';

type NamedEquipment = { id?: string; name: string };
type Room<T extends NamedEquipment> = { roomId: string; equipment?: readonly T[] };
type Group<T extends NamedEquipment> = {
  room_id: string;
  details?: RoomDetails;
  equipment?: readonly T[];
};

/** Read-only view of equipment for an active room. Current groups take precedence
 * over legacy embedded items with the same ID. Never copy items across rooms. */
export function getRoomEquipmentContext<T extends NamedEquipment>(
  room: Room<T>, groups: readonly Group<T>[],
): { details: RoomDetails | undefined; equipment: T[] } {
  const matches = groups.filter(group => group.room_id === room.roomId);
  const details = matches.find(group => group.details !== undefined)?.details;
  const current = matches.flatMap(group => group.equipment ?? []);
  const ids = new Set(current.flatMap(item => item.id === undefined ? [] : [item.id]));
  const legacy = (room.equipment ?? []).filter(item => item.id === undefined || !ids.has(item.id));
  return { details, equipment: [...current, ...legacy] };
}
