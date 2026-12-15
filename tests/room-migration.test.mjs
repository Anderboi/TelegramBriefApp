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

  const originalFields = rooms.map(({ roomId, ...room }) => room);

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

  assert.deepEqual(migrated.equipmentData, original.equipmentData);

  assert.deepEqual(migrated.constructionData, original.constructionData);

  assert.deepEqual(legacy, original);
});

test("Handles empty brief", () => {
  const legacy = {
    premisesData: null,
  };

  assert.deepEqual(migrateBriefState(legacy, 0), legacy);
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

  assert.deepEqual(migrateBriefState(migrated, 1), migrated);
});

test("Rejects malformed room data", () => {
  assert.throws(() => migrateBriefState({ premisesData: { rooms: null } }, 0));
});

test("Rejects unsupported storage version", () => {
  assert.throws(() => migrateBriefState({}, 99));
});
