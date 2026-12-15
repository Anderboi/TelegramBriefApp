import test from "node:test";
import assert from "node:assert/strict";
import {
  assignUnresolvedEquipment,
  formatRoomReference,
  isUnresolvedRoomRef,
  migrateLegacyRoomLinks,
  reconcileRoomLinks,
  resolveLegacyRoomReference,
  syncEquipmentRooms,
} from "../lib/room-links.ts";

const A = "11d7c348-9ed1-4a19-99d7-ff10775b00a1";
const B = "11d7c348-9ed1-4a19-99d7-ff10775b00b2";
const C = "11d7c348-9ed1-4a19-99d7-ff10775b00c3";
const rooms = [
  { roomId: A, name: "Кухня", order: 1 },
  { roomId: B, name: "Спальня", order: 2 },
];
const item = (id, room_id, name = "Стол") => ({ id, room_id, name, quantity: 2, manufacturer: "Тест", price: 1234, url: "https://example.com/item", description: "Сохранить" });
const group = (room_id, room_name, equipment) => ({ room_id, room_name, equipment });
const state = (overrides = {}) => ({
  premisesData: { rooms: structuredClone(rooms) },
  constructionData: null,
  equipmentData: null,
  engineeringData: null,
  commonData: { area: 84 },
  ...overrides,
});

test("unique legacy room name resolves to persistent ID", () => {
  assert.equal(resolveLegacyRoomReference("Кухня", rooms), A);
});

test("duplicate, missing and positional names are not guessed", () => {
  const duplicate = [...rooms, { roomId: C, name: "Спальня", order: 3 }];
  for (const name of ["Спальня", "Балкон", "room-0"]) {
    const result = resolveLegacyRoomReference(name, duplicate);
    assert.ok(isUnresolvedRoomRef(result));
    assert.ok(formatRoomReference(result, duplicate).includes(name));
  }
});

test("migration updates all linked sections without changing source or unrelated fields", () => {
  const material = { type: "Плитка", material: "Керамогранит", rooms: ["Кухня"] };
  const system = { id: 1, system: "Тёплый пол", rooms: ["Спальня"] };
  const legacy = state({
    constructionData: { floor: [material], ceiling: [material], walls: [material] },
    engineeringData: { heatingSystem: [system], warmFloorRooms: [system], conditioningSystem: [system], purificationSystem: [system], electricSystem: [system] },
    equipmentData: { rooms: [group("room-0", "Кухня", [item("one", "room-0")])] },
  });
  const before = structuredClone(legacy);
  const result = migrateLegacyRoomLinks(legacy);
  for (const key of ["floor", "ceiling", "walls"]) assert.deepEqual(result.constructionData[key][0].rooms, [A]);
  for (const key of Object.keys(legacy.engineeringData)) assert.deepEqual(result.engineeringData[key][0].rooms, [B]);
  assert.equal(result.equipmentData.rooms[0].room_id, A);
  assert.deepEqual(result.equipmentData.rooms[0].equipment[0], { ...item("one", "room-0"), room_id: A });
  assert.deepEqual(result.equipmentData.rooms[1].equipment, []);
  assert.deepEqual(result.commonData, before.commonData);
  assert.deepEqual(legacy, before);
});

test("index-name conflict preserves equipment as unassigned instead of guessing", () => {
  const original = item("one", "room-0");
  const result = migrateLegacyRoomLinks(state({ equipmentData: { rooms: [group("room-0", "Спальня", [original])] } }));
  assert.equal(result.equipmentData.rooms[0].equipment.length, 0);
  assert.equal(result.equipmentData.rooms[1].equipment.length, 0);
  const orphan = result.equipmentData.rooms[2];
  assert.ok(isUnresolvedRoomRef(orphan.room_id));
  assert.equal(orphan.room_name, "Спальня");
  assert.deepEqual(orphan.equipment[0], { ...original, room_id: orphan.room_id });
});

test("duplicate legacy room names do not silently receive equipment", () => {
  const duplicate = [...rooms, { roomId: C, name: "Спальня", order: 3 }];
  const result = migrateLegacyRoomLinks(state({ premisesData: { rooms: duplicate }, equipmentData: { rooms: [group("room-1", "Спальня", [item("one", "room-1")])] } }));
  assert.equal(result.equipmentData.rooms.slice(0, 3).every((g) => g.equipment.length === 0), true);
  assert.equal(result.equipmentData.rooms[3].equipment.length, 1);
});

test("renaming, reordering and adding rooms keep persistent links", () => {
  const original = state({
    equipmentData: { rooms: [group(A, "Кухня", [item("one", A)])] },
    constructionData: { floor: [{ type: "Плитка", material: "Камень", rooms: [A] }], walls: [], ceiling: [] },
    engineeringData: { heatingSystem: [{ id: 1, system: "Конвектор", rooms: [B] }] },
  });
  const next = { rooms: [{ ...rooms[1], order: 1 }, { ...rooms[0], name: "Кухня-гостиная", order: 2 }, { roomId: C, name: "Кабинет", order: 3 }] };
  const result = reconcileRoomLinks(original, next);
  assert.deepEqual(result.equipmentData.rooms.map((g) => g.room_id), [B, A, C]);
  assert.equal(result.equipmentData.rooms[1].room_name, "Кухня-гостиная");
  assert.equal(result.equipmentData.rooms[1].equipment[0].id, "one");
  assert.deepEqual(result.constructionData.floor[0].rooms, [A]);
  assert.deepEqual(result.engineeringData.heatingSystem[0].rooms, [B]);
});

test("deleting a room retains equipment and marks material and engineering references", () => {
  const original = state({
    equipmentData: { rooms: [group(A, "Кухня", [item("one", A)])] },
    constructionData: { floor: [{ type: "Плитка", material: "Камень", rooms: [A, B] }], ceiling: [], walls: [] },
    engineeringData: { heatingSystem: [{ id: 1, system: "Конвектор", rooms: [A] }] },
  });
  const next = { rooms: [{ ...rooms[1], order: 1 }] };
  const result = reconcileRoomLinks(original, next);
  assert.deepEqual(result.equipmentData.rooms[1].equipment, [item("one", A)]);
  assert.ok(isUnresolvedRoomRef(result.constructionData.floor[0].rooms[0]));
  assert.equal(result.constructionData.floor[0].rooms[1], B);
  assert.ok(formatRoomReference(result.engineeringData.heatingSystem[0].rooms[0], next.rooms).includes("Кухня"));
  assert.deepEqual(reconcileRoomLinks(result, next), result);
});

test("explicit reassignment merges items, preserving properties and unique item IDs", () => {
  const data = { rooms: [group(B, "Спальня", [item("same", B, "Кровать")]), group(A, "Удалённая кухня", [item("same", A)])] };
  const result = assignUnresolvedEquipment(data, A, B, [rooms[1]]);
  assert.equal(result.rooms.length, 1);
  const items = result.rooms[0].equipment;
  assert.equal(items.length, 2);
  assert.equal(new Set(items.map((i) => i.id)).size, 2);
  assert.ok(items.every((i) => i.room_id === B && i.price === 1234 && i.quantity === 2));
  assert.throws(() => assignUnresolvedEquipment(data, A, C, [rooms[1]]));
});

test("empty and unfilled sections remain unfilled", () => {
  const empty = state({ premisesData: null });
  assert.deepEqual(migrateLegacyRoomLinks(empty), empty);
  const result = reconcileRoomLinks(empty, { rooms });
  assert.equal(result.equipmentData, null);
  assert.equal(result.constructionData, null);
  assert.equal(result.engineeringData, null);
  assert.equal(syncEquipmentRooms(null, rooms).rooms.length, 2);
});

test("legacy embedded items are preserved on deletion", () => {
  const original = state({ premisesData: { rooms: [{ ...rooms[0], equipment: [item("embedded", A)] }, rooms[1]] } });
  const result = reconcileRoomLinks(original, { rooms: [rooms[1]] });
  assert.equal(result.equipmentData.rooms[1].equipment[0].id, "embedded");
  assert.ok(isUnresolvedRoomRef(result.equipmentData.rooms[1].room_id));
});
