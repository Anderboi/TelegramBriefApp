import test from "node:test";
import assert from "node:assert/strict";
import { CommonDataSchema, ObjectFormSchema, objectAnswers, objectSummary } from "../lib/brief-object.ts";
import { createBriefFile, parseBriefFile } from "../lib/brief-file.ts";
import { emptyBriefData } from "../lib/brief-entry.ts";
import { getBriefContext } from "../lib/brief-context.ts";

const base = { objectType: "apartment", areaInput: "64,5" };
const confirm = (draft) => CommonDataSchema.parse(objectAnswers(ObjectFormSchema.parse(draft)));
const values = (data) => objectSummary(data).rows.map((row) => row.value);

test("new forms require a home and area or an explicit unknown, without contact requirements", () => {
  for (const item of [{}, { areaInput: "1" }, { objectType: "house" }]) {
    assert.equal(ObjectFormSchema.safeParse(item).success, false);
  }
  assert.deepEqual(confirm(base), { objectType: "apartment", area: 64.5 });
  const pending = confirm({ objectType: "house", areaUnknown: true, budget: "discuss" });
  assert.equal(pending.area, undefined);
  assert.deepEqual(values(pending), ["Дом", "Пока неизвестна", "Обсудить с дизайнером"]);
  assert.equal(confirm({ ...base, phone: "+7" }).phone, undefined);
});

test("raw area wins over saved number, including partial and cleared values", () => {
  for (const areaInput of ["", "0", "-1", "1e5", "25,", "1.5.5", "1,222"]) {
    assert.equal(ObjectFormSchema.safeParse({ ...base, area: 30, areaInput }).success, false);
  }
  assert.equal(confirm({ ...base, area: 30, areaInput: " 62.45 " }).area, 62.45);
  assert.equal(confirm({ ...base, area: 30, areaUnknown: true }).area, undefined);
});

test("filled email, phone, date order and budget are validated", () => {
  for (const item of [{ phone: "123" }, { email: "a@" }, { startDate: "2026-11-10", finalDate: "2026-11-09" },
    ...["", "-1", "3 млн", "0", "99999999999999999999"].map((budgetAmount) => ({ budget: "amount", budgetAmount }))]) {
    assert.equal(ObjectFormSchema.safeParse({ ...base, ...item }).success, false);
  }
  assert.ok(values(confirm({ ...base, startDate: "2026-12-25", finalDate: "" })).includes("25.12.2026"));
  assert.ok(values(confirm({ ...base, finalDate: "2027-05-01" })).includes("01.05.2027"));
});

test("inactive details never leak into PDF, even on imported data", () => {
  const draft = { ...base, otherType: "Дача", budget: "unknown", budgetAmount: "555", budgetScope: "Двери" };
  const confirmed = confirm(draft);
  assert.equal(confirmed.otherType, undefined);
  assert.equal(confirmed.budgetAmount, undefined);
  assert.equal(confirmed.budgetScope, undefined);
  assert.deepEqual(values({ ...draft, area: 64.5 }), ["Квартира", "64,5 м²", "Пока не знаю"]);
});

test("privacy applies to PDF rows, metadata, name and contract, preserving editable answers", () => {
  const data = confirm({ ...base, clientSurname: "Иванова", clientName: "Анна", clientPatronymic: "Ивановна",
    address: "Тестовый адрес", email: "a@example.org", phone: "+79991234567", contractNumber: "XX-1", hideDetails: true });
  const restored = parseBriefFile(createBriefFile({ ...emptyBriefData(), commonData: data })).data.commonData;
  assert.deepEqual(restored, data);
  assert.deepEqual(objectSummary(restored), objectSummary(confirm(base)));
  const visible = objectSummary({ ...restored, hideDetails: false });
  assert.equal(visible.name, "Иванова Анна Ивановна");
  assert.equal(visible.contract, "XX-1");
});

test("legacy v1 answers and a partial old draft can still be imported and exported", () => {
  const old = { clientName: "Иван", clientSurname: "Тест", address: "Москва", email: "a@example.com", area: 50 };
  const state = { ...emptyBriefData(), commonData: old, drafts: { commonData: { ...old, area: 0, phone: "+7" } } };
  const file = JSON.parse(createBriefFile(state));
  file.fileVersion = 1; file.storageVersion = 4;
  const imported = parseBriefFile(JSON.stringify(file));
  assert.deepEqual(imported.data, state);
  assert.equal(JSON.parse(createBriefFile(imported.data)).fileVersion, 6);
  assert.equal(confirm({ ...old, objectType: "apartment" }).area, 50);
});

test("portable draft preserves unfinished input, confirmation still requires valid data", () => {
  const draft = { ...base, email: "a@", areaInput: "64,", budget: "amount", budgetAmount: "3 " };
  const state = { ...emptyBriefData(), drafts: { commonData: draft } };
  assert.deepEqual(parseBriefFile(createBriefFile(state)).data, state);
  assert.throws(() => createBriefFile({ ...state, commonData: draft }));
  assert.throws(() => createBriefFile({ ...state, drafts: { commonData: { ...draft, purpose: "bad" } } }));
});

test("current answers drive tips, metrics and PDF contents", () => {
  const draft = { ...base, purpose: "rent", condition: "prepared", budget: "amount",
    budgetAmount: "3 500 000", budgetScope: "С мебелью", timing: "До осени", goal: "Больше света" };
  const state = { ...emptyBriefData(), commonData: { area: 90 }, drafts: { commonData: draft } };
  const context = getBriefContext(state, 1);
  assert.deepEqual(context.metrics.map((m) => m.value), [64.5, 3500000]);
  assert.match(context.explanation, /аренду/);
  const rows = values(confirm(draft)).map((s) => s.replace(/\s/g, " "));
  for (const text of ["Под чистовую отделку", "Для сдачи в аренду", "3 500 000 руб.", "С мебелью", "До осени", "Больше света"]) {
    assert.ok(rows.includes(text));
  }
  draft.areaUnknown = true;
  draft.budget = "discuss";
  assert.deepEqual(getBriefContext(state, 1).metrics, []);
});
