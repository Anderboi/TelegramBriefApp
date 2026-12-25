import test from "node:test";
import assert from "node:assert/strict";
import { canUseStarterTemplate, countRooms, detectRoomType, missingTemplateNames, planRoomAdditions, roomTemplates } from "../lib/brief-space.ts";
import { spaceRecommendations } from "../lib/recommendations/space.ts";
const room = (name, id = "old", extra = {}) => ({ roomId: id, name, order: 1, ...extra });
const residents = habits => ({ adults: [], children: [], habits });
const ids = () => { let next = 0; return () => `new-${++next}`; };

test("quick add permits two rooms with the same name and unique IDs", () => {
  const plan = planRoomAdditions([room("Спальня")], ["Спальня", "Спальня"], ids());
  assert.equal(plan.fills.length, 0);
  assert.deepEqual(plan.appends.map(r => r.roomId), ["new-1", "new-2"]);
});
test("templates are additive, count duplicates and are idempotent", () => {
  const names = roomTemplates[2].names;
  const saved = [room(" спальня ", "existing"), room("Мастерская", "custom")];
  const plan = planRoomAdditions(saved, names, ids(), true);
  assert.equal(plan.appends.filter(r => r.name === "Спальня").length, 1);
  assert.equal(plan.fills.length, 0);
  assert.deepEqual(missingTemplateNames([...saved, ...plan.appends], names), []);
  assert.equal(saved[0].roomId, "existing");
});
test("old empty row is filled without replacing its ID", () => {
  const plan = planRoomAdditions([room("", "placeholder")], ["Гостиная", "Кухня"], ids());
  assert.equal(plan.fills[0].room.roomId, "placeholder");
  assert.equal(plan.fills[0].room.name, "Гостиная");
  assert.equal(plan.appends[0].roomId, "new-1");
});
test("blank room with existing metadata is never overwritten", () => {
  const original = [room("", "old", { area: 20, equipment: [{ name: "Стол" }] })];
  const before = structuredClone(original);
  assert.equal(planRoomAdditions(original, ["Кухня"], ids()).fills.length, 0);
  assert.deepEqual(original, before);
});
test("case and whitespace differences do not create template duplicates", () => {
  assert.equal(countRooms([room(" Ванная   комната ")], "ванная комната"), 1);
});
test("room categories are inferred conservatively", () => {
  assert.equal(detectRoomType("Кухня"), "wet");
  assert.equal(detectRoomType("Кухня-гостиная"), undefined);
  assert.equal(detectRoomType("Гардеробная"), "utility");
  assert.equal(detectRoomType("Мастерская"), undefined);
});
test("space recommendation never assumes a separate cabinet is required", () => {
  const data = { rooms: [room("Гостиная")] };
  const before = structuredClone(data);
  assert.match(spaceRecommendations(data, residents(["work"])).find(tip => tip.id === "space.work").explanation, /не обязателен/);
  assert.deepEqual(data, before);
  assert.match(spaceRecommendations({ rooms: [room("Кабинет")] }, residents(["study"]))[0].title, /кабинете/);
});
test("combination of cooking and guests creates one relevant prompt", () => {
  assert.equal(spaceRecommendations(null, residents(["cooking", "guests"])).filter(t => t.id === "space.dining").length, 1);
  assert.equal(spaceRecommendations(null, residents(["cooking"])).length, 0);
});
test("storage prompt changes with current room list", () => {
  assert.ok(spaceRecommendations({ rooms: [room("Спальня")] }, null).some(t => t.id === "space.storage"));
  assert.ok(!spaceRecommendations({ rooms: [room("Спальня"), room("Кладовая")] }, null).some(t => t.id === "space.storage"));
  assert.deepEqual(spaceRecommendations(null, null), []);
});

test("cleared previously confirmed room is not reused by a template", () => {
  const plan = planRoomAdditions([room("", "confirmed")], ["Гостиная"], ids(), true, ["confirmed"]);
  assert.equal(plan.fills.length, 0);
  assert.equal(plan.appends[0].roomId, "new-1");
});

test("starter templates are available for an empty list or one safe placeholder", () => {
  assert.equal(canUseStarterTemplate([]), true);
  assert.equal(canUseStarterTemplate([room("", "new")]), true);
  assert.equal(canUseStarterTemplate([room("  ", "new")]), true);
  assert.equal(canUseStarterTemplate([room("Спальня")]), false);
  assert.equal(canUseStarterTemplate([room("", "a"), room("", "b")]), false);
});
test("starter template never replaces a confirmed or detailed blank room", () => {
  assert.equal(canUseStarterTemplate([room("", "old")], ["old"]), false);
  assert.equal(canUseStarterTemplate([room("", "new", { area: 10 })]), false);
  assert.equal(canUseStarterTemplate([room("", "new", { type: "wet" })]), false);
  assert.equal(canUseStarterTemplate([room("", "new", { equipment: [{ name: "Стол" }] })]), false);
});
test("starter template uses exact room counts and hides after application", () => {
  for (const template of roomTemplates) {
    const original = [room("", "placeholder")];
    const plan = planRoomAdditions(original, template.names, ids());
    const result = [plan.fills[0].room, ...plan.appends];
    assert.deepEqual(result.map(r => r.name), [...template.names]);
    assert.equal(result[0].roomId, "placeholder");
    assert.equal(new Set(result.map(r => r.roomId)).size, result.length);
    assert.equal(canUseStarterTemplate(result), false);
  }
});
