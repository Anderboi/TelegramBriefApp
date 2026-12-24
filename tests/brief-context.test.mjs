import test from "node:test";
import assert from "node:assert/strict";
import { getBriefContext } from "../lib/brief-context.ts";

const empty = () => ({
  commonData: null, residentsData: null, premisesData: null,
  demolitionData: null, constructionData: null, equipmentData: null,
  engineeringData: null, drafts: {}, editorDraft: null,
});

test("not started sections do not invent zero values", () => {
  for (let step = 1; step <= 7; step++) {
    const context = getBriefContext(empty(), step);
    assert.deepEqual(context.metrics, []);
    assert.ok(context.question);
  }
  assert.equal(getBriefContext(empty(), 8), null);
});

test("only positive finite area is shown", () => {
  for (const area of [0, -1, NaN, Infinity]) {
    assert.deepEqual(getBriefContext({ ...empty(), commonData: { area } }, 1).metrics, []);
  }
  assert.equal(getBriefContext({ ...empty(), commonData: { area: 84.5 } }, 1).metrics[0].value, 84.5);
});

test("draft overrides confirmed values including empty lists", () => {
  const state = { ...empty(), residentsData: { adults: [{ height: 180 }], children: [{ age: 5 }] }, drafts: { residentsData: { adults: [], children: [] } } };
  const metrics = getBriefContext(state, 2).metrics;
  assert.deepEqual(metrics.map(m => m.value), [0, 0]);
  assert.ok(metrics.every(m => m.draft));
});

test("rooms count only named rows and area has independent draft status", () => {
  const state = { ...empty(), commonData: { area: 84 }, drafts: { premisesData: { rooms: [{ name: "Спальня" }, { name: "  " }, { name: "Кухня" }] } } };
  assert.deepEqual(getBriefContext(state, 3).metrics.map(m => [m.value, m.draft]), [[2, true], [84, false]]);
});

test("demolition counts explicitly selected flags", () => {
  const state = { ...empty(), demolitionData: { planChange: true, windowsChange: false, isOther: true } };
  assert.equal(getBriefContext(state, 4).metrics[0].value, 2);
  assert.equal(getBriefContext({ ...state, drafts: { demolitionData: { planChange: false } } }, 4).metrics[0].value, 0);
});

test("finishes and engineering count entries, not room assignments", () => {
  const state = { ...empty(), constructionData: { floor: [{ rooms: ["a", "b"] }], ceiling: [], walls: [undefined, {}] }, engineeringData: { heatingSystem: [{}], electricSystem: [{}, {}] } };
  assert.equal(getBriefContext(state, 5).metrics[0].value, 2);
  assert.equal(getBriefContext(state, 7).metrics[0].value, 3);
});

test("equipment counts positions, excludes unsubmitted editor", () => {
  const state = { ...empty(), equipmentData: { rooms: [{ equipment: [{ quantity: 6 }] }, { equipment: [{ quantity: 2 }] }] }, editorDraft: { section: "equipmentData", value: { isNew: true } } };
  assert.equal(getBriefContext(state, 6).metrics[0].value, 2);
  assert.deepEqual(getBriefContext(empty(), 6).metrics, []);
});
