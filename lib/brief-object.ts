import { isValidPhoneNumber } from "react-phone-number-input";
import { z } from "zod";

export const homes = {
  apartment: "Квартира", house: "Дом", townhouse: "Таунхаус", other: "Другое",
};
export const conditions = {
  bare: "Без отделки", prepared: "Под чистовую отделку",
  finished: "С готовой отделкой", livedIn: "Есть старый ремонт", unknown: "Пока не знаю",
};
export const purposes = {
  live: "Для постоянной жизни", holidays: "Для отдыха",
  rent: "Для сдачи в аренду", sale: "Для продажи", unknown: "Пока не решили",
};
export const budgets = {
  amount: "Есть ориентир", discuss: "Обсудить с дизайнером", unknown: "Пока не знаю",
};

const optionalText = z.string().optional();
const optionalDate = z.string().date("Проверьте дату").or(z.literal("")).optional();
const fields = z.object({
  objectType: z.enum(["apartment", "house", "townhouse", "other"]).optional(),
  otherType: optionalText,
  condition: z.enum(["bare", "prepared", "finished", "livedIn", "unknown"]).optional(),
  area: z.number().finite().positive().optional(),
  areaUnknown: z.boolean().optional(),
  purpose: z.enum(["live", "holidays", "rent", "sale", "unknown"]).optional(),
  goal: optionalText,
  budget: z.enum(["amount", "discuss", "unknown"]).optional(),
  budgetAmount: optionalText,
  budgetScope: optionalText,
  timing: optionalText,
  startDate: optionalDate,
  finalDate: optionalDate,
  clientName: optionalText,
  clientSurname: optionalText,
  clientPatronymic: optionalText,
  email: z.string().email("Проверьте адрес электронной почты").or(z.literal("")).optional(),
  phone: z.string().refine((v) => !v || isValidPhoneNumber(v), "Проверьте номер телефона").optional(),
  address: optionalText,
  contractNumber: optionalText,
  hideDetails: z.boolean().optional(),
}).strict();

// Stored drafts retain the exact input, including an unfinished decimal or email.
// Existing v4 snapshots use numeric area and may contain the old +7 placeholder.
export const ObjectDraftSchema = fields.extend({
  area: z.number().finite().optional(),
  areaInput: optionalText,
  email: optionalText, phone: optionalText, startDate: optionalText, finalDate: optionalText,
});
export type ObjectDraft = z.infer<typeof ObjectDraftSchema>;

export function readArea(data: ObjectDraft) {
  if (data.areaUnknown) return undefined;
  if (data.areaInput === undefined) return data.area;
  const text = data.areaInput.trim();
  if (!/^\d+(?:[.,]\d{1,2})?$/.test(text)) return undefined;
  const value = Number(text.replace(",", "."));
  return Number.isFinite(value) && value > 0 ? value : undefined;
}

export function readBudget(text?: string) {
  const digits = text?.trim().replace(/[ \u00a0\u202f]/g, "");
  if (!digits || !/^\d+$/.test(digits)) return undefined;
  const value = Number(digits);
  return Number.isSafeInteger(value) && value > 0 ? value : undefined;
}

export const CommonDataSchema = fields.superRefine((v, ctx) => {
  function error(key: keyof typeof v, message: string) {
    ctx.addIssue({ code: "custom", path: [key], message });
  }
  // Already confirmed v1 answers stay valid without inventing a home type.
  const legacy = v.clientName && v.clientSurname && v.email && v.address && v.area;
  if (!v.objectType && !legacy) error("objectType", "Выберите тип жилья");
  if (v.areaUnknown && v.area !== undefined) error("area", "Проверьте площадь");
  if (!v.areaUnknown && !v.area) error("area", "Укажите площадь или отметьте, что пока её не знаете");
  if (v.budget === "amount" && !readBudget(v.budgetAmount)) {
    error("budgetAmount", "Укажите сумму в целых рублях, например 3 500 000");
  }
  if (v.startDate && v.finalDate && v.finalDate < v.startDate) {
    error("finalDate", "Дата окончания не может быть раньше начала проекта");
  }
});
export type CommonFormValues = z.infer<typeof CommonDataSchema>;

export function objectAnswers(draft: ObjectDraft): CommonFormValues {
  const data = { ...draft };
  delete data.areaInput;
  if (data.objectType !== "other") delete data.otherType;
  if (data.budget !== "amount") {
    delete data.budgetAmount;
    delete data.budgetScope;
  }
  data.area = readArea(draft);
  if (data.phone === "+7") delete data.phone;
  if (data.email) data.email = data.email.trim();
  if (data.budgetAmount) data.budgetAmount = data.budgetAmount.trim();
  return data;
}

export const ObjectFormSchema = ObjectDraftSchema.superRefine((draft, ctx) => {
  const result = CommonDataSchema.safeParse(objectAnswers(draft));
  if (!draft.objectType) {
    ctx.addIssue({ code: "custom", path: ["objectType"], message: "Выберите тип жилья" });
  }
  if (!result.success) {
    for (const issue of result.error.issues) {
      if (issue.path[0] === "objectType") continue;
      if (issue.path[0] === "area") {
        ctx.addIssue({ code: "custom", path: ["areaInput"], message: draft.areaInput?.trim()
          ? "Введите площадь больше нуля, например 64,5" : "Укажите площадь или выберите «Пока не знаю площадь»" });
      } else ctx.addIssue(issue);
    }
  }
});

const date = (value?: string) => value?.split("-").reverse().join(".");

export function objectSummary(data: CommonFormValues) {
  const rows: { label: string; value: string }[] = [];
  function add(label: string, value?: string) {
    if (value?.trim()) rows.push({ label, value: value.trim() });
  }
  const name = data.hideDetails ? "" : [data.clientSurname, data.clientName, data.clientPatronymic]
    .map((part) => part?.trim()).filter(Boolean).join(" ");
  if (data.objectType) add("Тип жилья", data.objectType === "other" && data.otherType?.trim()
    ? data.otherType : homes[data.objectType]);
  if (data.condition) add("Состояние", conditions[data.condition]);
  add("Площадь", data.areaUnknown ? "Пока неизвестна" : data.area && data.area > 0
    ? data.area.toLocaleString("ru-RU", { maximumFractionDigits: 8 }) + " м²" : undefined);
  if (data.purpose) add("Назначение", purposes[data.purpose]);
  add("Цель ремонта", data.goal);
  if (data.budget === "amount") {
    const amount = readBudget(data.budgetAmount);
    if (amount) add("Ориентир по бюджету", amount.toLocaleString("ru-RU") + " руб.");
    add("Что входит в бюджет", data.budgetScope);
  } else if (data.budget) add("Бюджет", budgets[data.budget]);
  add("Пожелания по срокам", data.timing);
  add("Начало проекта", date(data.startDate));
  add("Окончание проекта", date(data.finalDate));
  if (!data.hideDetails) {
    add("Адрес", data.address);
    add("Заказчик", name);
    add("Телефон", data.phone);
    add("Электронная почта", data.email);
  }
  return { rows, name, contract: data.hideDetails ? undefined : data.contractNumber?.trim() };
}
