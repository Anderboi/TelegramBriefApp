import test from "node:test";
import assert from "node:assert/strict";
import { migrateBriefState } from "../lib/store/migrations.ts";
import { firstDraftStep, withoutDraft, reconcileDependentDrafts } from "../lib/store/drafts.ts";

const A = "11d7c348-9ed1-4a19-99d7-ff10775b00a1";
const B = "11d7c348-9ed1-4a19-99d7-ff10775b00b2";
const rooms = { rooms: [{ roomId: A, order: 1, name: "Кухня" }, { roomId: B, order: 2, name: "Спальня" }] };

test("v2 initializes drafts without changing confirmed answers", () => {
  const old = { premisesData: rooms, commonData: { area: 84 } };
  assert.deepEqual(migrateBriefState(old, 2), { ...old, drafts: {}, editorDraft: null });
});
test("v3 leaves unfinished and invalid answers unchanged", () => {
  const state = { drafts: { commonData: { email: "a@", area: 0 } }, commonData: null };
  assert.deepEqual(migrateBriefState(state, 3), { ...state, editorDraft: null });
});
test("confirmation clears only its own draft", () => {
  const drafts = { commonData: { email: "a@" }, engineeringData: {} };
  assert.deepEqual(withoutDraft(drafts, "commonData"), { engineeringData: {} });
  assert.equal(firstDraftStep(drafts), 1);
  assert.equal(firstDraftStep(withoutDraft(drafts, "commonData")), 7);
  assert.equal(firstDraftStep({}), null);
  assert.equal(drafts.commonData.email, "a@");
});
test("pending links survive renaming, reordering and deletion", () => {
  const drafts = {
    premisesData: rooms,
    constructionData: { floor: [{ type: "", material: "Камень", rooms: [A, B] }], walls: [], ceiling: [] },
    engineeringData: { heatingSystem: [{ id: 1, system: "Конвектор", rooms: [A] }] },
    equipmentData: { rooms: [{ room_id: A, room_name: "Кухня", equipment: [{ id: "one", name: "Стол", room_id: A }] }] },
  };
  const original = structuredClone(drafts);
  const renamed = { rooms: [{ ...rooms.rooms[1], order: 1 }, { ...rooms.rooms[0], name: "Кухня-гостиная", order: 2 }] };
  const updated = reconcileDependentDrafts(drafts, rooms, renamed);
  assert.equal(updated.premisesData, undefined);
  assert.deepEqual(updated.constructionData.floor[0].rooms, [A, B]);
  assert.equal(updated.equipmentData.rooms[1].room_name, "Кухня-гостиная");
  const deleted = reconcileDependentDrafts(updated, renamed, { rooms: [renamed.rooms[0]] });
  assert.ok(deleted.constructionData.floor[0].rooms[0].startsWith("unresolved:"));
  assert.ok(deleted.engineeringData.heatingSystem[0].rooms[0].startsWith("unresolved:"));
  assert.equal(deleted.equipmentData.rooms[1].equipment[0].name, "Стол");
  assert.deepEqual(drafts, original);
});
test("no draft is invented for untouched sections", () => {
  const pending = { commonData: { email: "a@" } };
  assert.deepEqual(reconcileDependentDrafts(pending, null, rooms), pending);
});
