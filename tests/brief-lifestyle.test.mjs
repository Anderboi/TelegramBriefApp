import test from "node:test";
import assert from "node:assert/strict";
import { ResidentsFormSchema, ResidentsSchema, residentsAnswers, residentsSummary, toResidentsDraft, lifestyleTip } from "../lib/brief-lifestyle.ts";
import { createBriefFile, parseBriefFile } from "../lib/brief-file.ts";
import { emptyBriefData } from "../lib/brief-entry.ts";
const empty = () => ({ adults: [], children: [] });
const confirm = (draft) => ResidentsSchema.parse(residentsAnswers(ResidentsFormSchema.parse(draft)));
const canonical = (value) => JSON.parse(JSON.stringify(value));
const rows = (value) => residentsSummary(value).map((row) => row.value);

test("new users can confirm without demographic details or invented pet status", () => {
  const data = confirm(empty());
  assert.equal(data.hasPets, undefined);
  assert.equal(data.petStatus, undefined);
  assert.deepEqual(rows(data), ["Пока не указан"]);
  assert.deepEqual(canonical(confirm({ adults: [{}], children: [{}] })), { adults: [{}], children: [{}] });
});
test("legacy confirmed residents retain all recorded fields", () => {
  const old = { adults: [{ height: 186, gender: "male" }], children: [{ age: 12 }], hasPets: true, petDetails: "Кошка", hobbies: "Музыка", healthIssues: "Без порогов" };
  assert.equal(ResidentsSchema.safeParse(old).success, true);
  const data = confirm(toResidentsDraft(old));
  for (const key of Object.keys(old)) assert.deepEqual(data[key], old[key]);
  assert.ok(rows(data).includes("Кошка"));
  assert.ok(rows(data).includes("Без порогов"));
});
test("old unconfirmed zero placeholders are not interpreted as infant or height", () => {
  const data = confirm({ adults: [{ height: 0, gender: "" }], children: [{ age: 0 }] });
  assert.equal(data.adults[0].height, undefined);
  assert.equal(data.children[0].age, undefined);
  assert.equal(confirm({ adults: [], children: [{ ageInput: "0" }] }).children[0].age, 0);
  assert.equal(confirm(toResidentsDraft({ adults: [], children: [{ age: 0 }] })).children[0].age, 0);
});
test("invalid raw numeric strings block confirmation; decimal comma works", () => {
  for (const heightInput of ["-5", "0", "251", "175,", "1e2", "abc"]) assert.equal(ResidentsFormSchema.safeParse({ adults: [{ heightInput }], children: [] }).success, false);
  for (const ageInput of ["-1", "19", "8,", "abc"]) assert.equal(ResidentsFormSchema.safeParse({ adults: [], children: [{ ageInput }] }).success, false);
  assert.equal(confirm({ adults: [{ heightInput: "175,5" }], children: [] }).adults[0].height, 175.5);
});
test("explicit unknown pets does not imply no; inactive details stay editable but not in PDF", () => {
  const data = confirm({ ...empty(), hasPets: true, petStatus: "unknown", petDetails: "Кошка" });
  assert.equal(data.hasPets, undefined);
  assert.equal(data.petDetails, "Кошка");
  assert.ok(rows(data).includes("Пока не знаю"));
  assert.ok(!rows(data).includes("Кошка"));
});
test("habits are deduplicated, described in PDF, and change the context", () => {
  const data = confirm({ ...empty(), habits: ["work", "reading", "work"], habitNotes: "Нужна тишина", householdPending: true });
  assert.deepEqual(data.habits, ["work", "reading"]);
  assert.match(rows(data).join(" "), /Работаю дома/);
  assert.match(rows(data).join(" "), /Нужна тишина/);
  assert.match(lifestyleTip(data).question, /сосредоточиться/);
});
test("legacy v1 and v2 files remain readable and are re-exported as v3", () => {
  const state = { ...emptyBriefData(), residentsData: { adults: [{ height: 180, gender: "male" }], children: [{ age: 5 }], hasPets: false } };
  for (const fileVersion of [1, 2]) {
    const file = JSON.parse(createBriefFile(state)); file.fileVersion = fileVersion; file.storageVersion = 4;
    const restored = parseBriefFile(JSON.stringify(file));
    assert.deepEqual(restored.data, state);
    assert.equal(restored.fileVersion, 5);
  }
});
test("v3 round-trip preserves new confirmed answers and unfinished raw text", () => {
  const state = { ...emptyBriefData(), residentsData: canonical(confirm({ ...empty(), habits: ["work"], petStatus: "unknown" })), drafts: { residentsData: { adults: [{ heightInput: "175," }], children: [{ ageInput: "" }], habits: ["reading"] } } };
  assert.deepEqual(parseBriefFile(createBriefFile(state)).data, state);
  const file = JSON.parse(createBriefFile(state));
  file.data.residentsData.adults = [{ heightInput: "175," }];
  assert.throws(() => parseBriefFile(JSON.stringify(file)));
});
