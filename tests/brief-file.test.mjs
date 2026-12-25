import test from "node:test";
import assert from "node:assert/strict";
import {
  createBriefFile, parseBriefFile, BriefFileError, MAX_BRIEF_FILE_BYTES,
} from "../lib/brief-file.ts";

const A = "11d7c348-9ed1-4a19-99d7-ff10775b00a1";
const B = "11d7c348-9ed1-4a19-99d7-ff10775b00b2";
const now = new Date("2026-12-23T12:00:00.000Z");
const empty = () => ({ commonData: null, residentsData: null, premisesData: null, interiorData: null,
  demolitionData: null, constructionData: null, equipmentData: null,
  engineeringData: null, drafts: {}, editorDraft: null, lastStep: null });
const common = { clientName: "Анна", clientSurname: "Тест", email: "test@example.com", address: "Тестовый адрес", area: 80 };
const premises = { rooms: [{ roomId: A, order: 1, name: "Кухня" }, { roomId: B, order: 2, name: "Кабинет" }] };
const equipment = { rooms: [{ room_id: A, room_name: "Кухня", equipment: [{ id: "item1", room_id: A, name: "Стол", price: 42000 }] }] };
const editor = { section: "equipmentData", value: { roomId: A, roomIndex: 0, id: "item2", name: "", category: "Мебель", quantity: 1, manufacturer: "", url: "https://", price: "", description: "На шесть человек", isNew: true } };
const sample = () => ({ ...empty(), commonData: common, premisesData: premises, equipmentData: equipment, lastStep: 6, editorDraft: editor, drafts: { commonData: { ...common, email: "a@", area: 0 }, equipmentData: { rooms: [{ room_id: A, room_name: "Кухня", equipment: [{ id: "item1", room_id: A, name: "Стол", url: "https://", price: -1 }] }] } } });
const envelope = (state = empty()) => JSON.parse(createBriefFile(state, now));

test("empty brief round trips", () => assert.deepEqual(parseBriefFile(createBriefFile(empty(), now)).data, empty()));
test("confirmed answers, invalid drafts, editor and room IDs round trip", () => {
  const state = sample();
  const before = structuredClone(state);
  const decoded = parseBriefFile(createBriefFile(state, now));
  assert.deepEqual(decoded.data, before);
  assert.deepEqual(state, before);
  assert.equal(decoded.exportedAt, now.toISOString());
});
test("only whitelisted state fields are exported", () => {
  const file = envelope({ ...empty(), retrySave() {}, internal: "not exported" });
  assert.equal("internal" in file.data, false);
  assert.equal("retrySave" in file.data, false);
});
test("invalid JSON and unknown versions are rejected", () => {
  assert.throws(() => parseBriefFile("{"), BriefFileError);
  for (const patch of [{ fileVersion: 99 }, { storageVersion: 99 }, { format: "other" }]) {
    assert.throws(() => parseBriefFile(JSON.stringify({ ...envelope(), ...patch })), BriefFileError);
  }
});
test("unknown fields and unsafe keys are rejected", () => {
  const file = envelope();
  file.data.unexpected = true;
  assert.throws(() => parseBriefFile(JSON.stringify(file)), BriefFileError);
  const hostile = createBriefFile(empty(), now).replace('"drafts": {}', '"drafts": {"__proto__": {"polluted": true}}');
  assert.throws(() => parseBriefFile(hostile), BriefFileError);
});
test("raw shape differs from business validation", () => {
  const file = envelope(sample());
  file.data.commonData.email = "broken";
  assert.throws(() => parseBriefFile(JSON.stringify(file)), BriefFileError);
  const bad = envelope(sample());
  bad.data.drafts.commonData.area = "not a number";
  assert.throws(() => parseBriefFile(JSON.stringify(bad)), BriefFileError);
});
test("duplicate room IDs are rejected", () => {
  const file = envelope(sample());
  file.data.drafts.premisesData = { rooms: [premises.rooms[0], premises.rooms[0]] };
  assert.throws(() => parseBriefFile(JSON.stringify(file)), BriefFileError);
});
test("equipment cannot be silently attached to another group", () => {
  const file = envelope(sample());
  file.data.equipmentData.rooms[0].equipment[0].room_id = B;
  assert.throws(() => parseBriefFile(JSON.stringify(file)), BriefFileError);
});
test("deleted and unresolved room references survive", () => {
  const state = { ...empty(), premisesData: premises, constructionData: { floor: [{ type: "", material: "Камень", rooms: ["unresolved:Старая спальня"] }], ceiling: [], walls: [] } };
  assert.deepEqual(parseBriefFile(createBriefFile(state, now)).data, state);
});
test("open editor cannot target a missing object", () => {
  const file = envelope(sample());
  file.data.editorDraft.value.isNew = false;
  assert.throws(() => parseBriefFile(JSON.stringify(file)), BriefFileError);
});
test("brand new editor can target a room without a saved equipment section", () => {
  const state = { ...empty(), premisesData: premises, editorDraft: editor, lastStep: 6 };
  assert.deepEqual(parseBriefFile(createBriefFile(state, now)).data, state);
});
test("oversize files are rejected before JSON parsing", () => {
  assert.throws(() => parseBriefFile("я".repeat(MAX_BRIEF_FILE_BYTES)), BriefFileError);
});

 test("Old v1-v3 files keep demolition and initialize interior as unconfirmed",()=>{
   for(const version of [1,2,3]){
     const file=envelope({...empty(),demolitionData:{planChange:true,planChangeInfo:"Объединить кухню и гостиную"},lastStep:4});
     delete file.data.interiorData; file.fileVersion=version; file.storageVersion=4;
     const restored=parseBriefFile(JSON.stringify(file));
     assert.equal(restored.fileVersion,5);
     assert.equal(restored.storageVersion,5);
     assert.equal(restored.data.lastStep,5);
     assert.equal(restored.data.interiorData,null);
     assert.deepEqual(restored.data.demolitionData,file.data.demolitionData);
   }
 });
 test("Interior answers and unfinished draft round trip separately",()=>{
   const state={...empty(),interiorData:{direction:"designer",palettes:["warm"],references:"https://example.com"},drafts:{interiorData:{likes:"Ещё не закончил",styles:["modern"]}}};
   assert.deepEqual(parseBriefFile(createBriefFile(state)).data,state);
 });
 test("Unknown interior values are rejected",()=>{
   const file=envelope(); file.data.interiorData={palettes:["unknown-color"]};
   assert.throws(()=>parseBriefFile(JSON.stringify(file)),BriefFileError);
 });
