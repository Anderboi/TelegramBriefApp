import test from "node:test";
import assert from "node:assert/strict";
import { validate as isUuid } from "uuid";

import { migrateBriefState } from "../lib/store/migrations.ts";

test("Migrates legacy rooms to unique UUIDs", () => {
  const legacy = {
    premisesData: {
      rooms: [
        { name: "Кухня", order: 1, area: 15 },
        { name: "Спальня", order: 2, area: 18 },
        { name: "Спальня", order: 3, area: 12 },
      ],
    },
  };

  const migrated = migrateBriefState(legacy, 0);
  const rooms = migrated.premisesData.rooms;

  assert.equal(rooms.length, 3);

  assert.ok(rooms.every((room) => isUuid(room.roomId)));

  assert.equal(new Set(rooms.map((room) => room.roomId)).size, 3);

  const originalFields = rooms.map((room) => {
    const original = { ...room };
    delete original.roomId;
    return original;
  });

  assert.deepEqual(originalFields, legacy.premisesData.rooms);
});

test("Preserves other brief data", () => {
  const legacy = {
    commonData: { area: 84 },
    premisesData: {
      rooms: [{ name: "Кухня", order: 1 }],
    },
    equipmentData: {
      rooms: [
        {
          room_id: "room-0",
          room_name: "Кухня",
          equipment: [
            {
              id: "item-1",
              name: "Холодильник",
              room_id: "room-0",
              quantity: 1,
            },
          ],
        },
      ],
    },
    constructionData: {
      floor: [
        {
          type: "Плитка",
          material: "Керамогранит",
          rooms: ["Кухня"],
        },
      ],
    },
  };

  const original = structuredClone(legacy);
  const migrated = migrateBriefState(legacy, 0);

  assert.deepEqual(migrated.commonData, original.commonData);

  const id = migrated.premisesData.rooms[0].roomId;
  assert.deepEqual(migrated.equipmentData.rooms[0], {
    ...original.equipmentData.rooms[0],
    room_id: id,
    equipment: [{ ...original.equipmentData.rooms[0].equipment[0], room_id: id }],
  });
  assert.deepEqual(migrated.constructionData, {
    floor: [{ ...original.constructionData.floor[0], rooms: [id] }],
    ceiling: [],
    walls: [],
  });

  assert.deepEqual(legacy, original);
});

test("Handles empty brief", () => {
  const legacy = {
    premisesData: null,
  };

  assert.deepEqual(migrateBriefState(legacy, 0), {
    ...legacy,
    constructionData: null,
    equipmentData: null,
    engineeringData: null,
    drafts: {},
    editorDraft: null,
  });
});

test("Keeps UUIDs on subsequent hydration", () => {
  const migrated = migrateBriefState(
    {
      premisesData: {
        rooms: [{ name: "Кухня", order: 1 }],
      },
    },
    0,
  );

  assert.deepEqual(migrateBriefState(migrated, 4), migrated);
});

test("Rejects malformed room data", () => {
  assert.throws(() => migrateBriefState({ premisesData: { rooms: null } }, 0));
});

test("Rejects unsupported storage version", () => {
  assert.throws(() => migrateBriefState({}, 99));
});


test("v1 migration preserves existing UUIDs and resolves only unambiguous legacy links", () => {
  const A = "11d7c348-9ed1-4a19-99d7-ff10775b00a1";
  const B = "11d7c348-9ed1-4a19-99d7-ff10775b00b2";
  const C = "11d7c348-9ed1-4a19-99d7-ff10775b00c3";
  const legacy = {
    premisesData: { rooms: [
      { roomId: A, name: "Кухня", order: 1 },
      { roomId: B, name: "Спальня", order: 2 },
      { roomId: C, name: "Спальня", order: 3 },
    ] },
    constructionData: { floor: [{ type: "Плитка", material: "Камень", rooms: ["Кухня", "Спальня"] }], walls: [null], ceiling: [] },
    equipmentData: { rooms: [{ room_id: "room-0", room_name: "Спальня", equipment: [{ id: "item", name: "Кровать", room_id: "room-0", quantity: 1 }] }] },
    engineeringData: { warmFloorRooms: [{ id: 1, system: "Тёплый пол", rooms: ["Кухня"] }] },
  };
  const snapshot = structuredClone(legacy);
  const migrated = migrateBriefState(legacy, 1);
  assert.deepEqual(migrated.premisesData, legacy.premisesData);
  assert.deepEqual(migrated.constructionData.floor[0].rooms, [A, "unresolved:Спальня"]);
  assert.deepEqual(migrated.constructionData.walls, []);
  assert.deepEqual(migrated.engineeringData.warmFloorRooms[0].rooms, [A]);
  assert.equal(migrated.equipmentData.rooms[3].equipment[0].name, "Кровать");
  assert.ok(migrated.equipmentData.rooms[3].room_id.startsWith("unresolved:"));
  assert.deepEqual(legacy, snapshot);
  assert.deepEqual(migrateBriefState(migrated, 4), migrated);
});

test("rejects duplicate UUIDs and malformed reference arrays", () => {
  const room = { roomId: "11d7c348-9ed1-4a19-99d7-ff10775b00a1", name: "Кухня", order: 1 };
  assert.throws(() => migrateBriefState({ premisesData: { rooms: [room, room] } }, 1));
  assert.throws(() => migrateBriefState({ premisesData: { rooms: [room] }, constructionData: { floor: [{ rooms: [42] }] } }, 1));
});
