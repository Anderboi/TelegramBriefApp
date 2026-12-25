import test from "node:test";
import assert from "node:assert/strict";
import { applyEditorToDraft, editorDraftStep } from "../lib/store/editor-drafts.ts";
import { migrateBriefState } from "../lib/store/migrations.ts";

const editor = { section: "equipmentData", value: { roomId: "room", roomIndex: 0, id: "item", name: "", category: "Другое", quantity: 1, manufacturer: "", url: "", price: "", description: "незавершённый ввод", isNew: true } };

test("v3 migration preserves raw section drafts and initializes editor", () => {
  const old = { drafts: { commonData: { email: "a@" } }, equipmentData: null };
  assert.deepEqual(migrateBriefState(old, 3), { ...old, editorDraft: null });
});
test("v4 roundtrip retains unfinished editor without validation", () => {
  const state = { editorDraft: editor, drafts: {} };
  const restored = migrateBriefState(JSON.parse(JSON.stringify(state)), 4);
  assert.deepEqual(restored, state);
  assert.equal(editorDraftStep(restored.editorDraft), 7);
});
test("editor routes to its own step", () => {
  assert.equal(editorDraftStep(null), null);
  assert.equal(editorDraftStep({ section: "constructionData" }), 6);
  assert.equal(editorDraftStep({ section: "engineeringData" }), 8);
});
test("apply clears editor and updates only the section draft", () => {
  const state = { editorDraft: editor, drafts: { commonData: { email: "a@" } }, equipmentData: null };
  const values = { rooms: [] };
  const next = applyEditorToDraft(state, "equipmentData", values);
  assert.deepEqual(next, { editorDraft: null, drafts: { ...state.drafts, equipmentData: values } });
  assert.equal(state.equipmentData, null);
  assert.equal(state.editorDraft, editor);
});
test("rejects duplicate apply and mismatched section", () => {
  assert.throws(() => applyEditorToDraft({ editorDraft: null, drafts: {} }, "equipmentData", { rooms: [] }));
  assert.throws(() => applyEditorToDraft({ editorDraft: editor, drafts: {} }, "engineeringData", {}));
});
