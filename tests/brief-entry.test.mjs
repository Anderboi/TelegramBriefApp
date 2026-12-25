import test from "node:test";
import assert from "node:assert/strict";
import { emptyBriefData, hasBriefContent } from "../lib/brief-entry.ts";

test("An empty brief is not a started brief", () => {
  assert.equal(hasBriefContent(emptyBriefData()), false);
});
test("A stored step alone does not count as a response", () => {
  assert.equal(hasBriefContent({ ...emptyBriefData(), lastStep: 1 }), false);
});
test("Every confirmed section counts as started", () => {
  for (const key of ["commonData", "residentsData", "premisesData", "interiorData", "demolitionData", "constructionData", "equipmentData", "engineeringData"]) {
    assert.equal(hasBriefContent({ ...emptyBriefData(), [key]: {} }), true);
  }
});
test("Unfinished form and editor are recognized as content", () => {
  assert.equal(hasBriefContent({ ...emptyBriefData(), drafts: { commonData: {} } }), true);
  assert.equal(hasBriefContent({ ...emptyBriefData(), editorDraft: { section: "equipmentData", value: {} } }), true);
});
test("Reset creates independent complete empty snapshots", () => {
  const first = emptyBriefData();
  first.drafts.commonData = {};
  const second = emptyBriefData();
  assert.equal(hasBriefContent(second), false);
  assert.equal(second.lastStep, null);
  assert.equal(second.editorDraft, null);
  assert.equal(Object.keys(second).length, 11);
  assert.notEqual(first.drafts, second.drafts);
});
