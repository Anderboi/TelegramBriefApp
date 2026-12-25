import { z } from "zod";

export const habits = {
  work: "Работаю дома",
  study: "Учусь дома",
  cooking: "Часто готовлю",
  guests: "Принимаю гостей",
  reading: "Читаю",
  music: "Слушаю или играю музыку",
  sport: "Занимаюсь спортом дома",
  quiet: "Ценю тишину и уединение",
} as const;
export const habitKeys = ["work", "study", "cooking", "guests", "reading", "music", "sport", "quiet"] as const;
export type Habit = (typeof habitKeys)[number];
export const petStatuses = { yes: "Да", no: "Нет", unknown: "Пока не знаю" } as const;
export type PetStatus = keyof typeof petStatuses;

const text = z.string().optional();
const adult = z.object({ height: z.number().finite().positive().max(250).optional(), gender: text }).strict();
// Zero years is a valid answer for an infant. Earlier confirmed answers may be fractional.
const child = z.object({ age: z.number().finite().min(0).max(18).optional() }).strict();
const fields = z.object({
  adults: z.array(adult),
  children: z.array(child),
  householdPending: z.boolean().optional(),
  habits: z.array(z.enum(habitKeys)).optional(),
  habitNotes: text,
  hobbies: text,
  healthIssues: text,
  hasPets: z.boolean().optional(),
  petStatus: z.enum(["yes", "no", "unknown"]).optional(),
  petDetails: text,
}).strict();
export const ResidentsSchema = fields;
export type ResidentsFormValues = z.infer<typeof ResidentsSchema>;

// Raw numeric inputs are stored separately, preserving invalid and unfinished text.
// Old v4 drafts can contain zero as an empty placeholder, or null from JSON serialization.
export const ResidentsDraftSchema = fields.extend({
  adults: z.array(adult.extend({ height: z.number().finite().nullish(), heightInput: text })),
  children: z.array(child.extend({ age: z.number().finite().nullish(), ageInput: text })),
});
export type ResidentsDraft = z.infer<typeof ResidentsDraftSchema>;

export function toResidentsDraft(data: ResidentsFormValues | null): ResidentsDraft {
  if (!data) return { adults: [], children: [] };
  return {
    ...data,
    adults: data.adults.map((person) => ({ ...person, heightInput: person.height == null ? "" : String(person.height) })),
    children: data.children.map((person) => ({ ...person, ageInput: person.age == null ? "" : String(person.age) })),
  };
}

function numericInput(input: string | undefined, old: number | null | undefined): string {
  // Legacy zero in an unconfirmed draft was a placeholder, not a child's age.
  return input ?? (old != null && old !== 0 ? String(old) : "");
}
export function heightInput(person: ResidentsDraft["adults"][number]) {
  return numericInput(person.heightInput, person.height);
}
export function ageInput(person: ResidentsDraft["children"][number]) {
  return numericInput(person.ageInput, person.age);
}
function parseNumeric(text: string): number | undefined {
  const value = text.trim();
  if (!/^\d+(?:[.,]\d+)?$/.test(value)) return undefined;
  const number = Number(value.replace(",", "."));
  return Number.isFinite(number) ? number : undefined;
}
export function getPetStatus(data: Pick<ResidentsDraft, "petStatus" | "hasPets">): PetStatus | undefined {
  return data.petStatus ?? (data.hasPets === undefined ? undefined : data.hasPets ? "yes" : "no");
}

export function residentsAnswers(draft: ResidentsDraft): ResidentsFormValues {
  const status = getPetStatus(draft);
  return {
    ...draft,
    adults: draft.adults.map((person) => ({ gender: person.gender, height: parseNumeric(heightInput(person)) })),
    children: draft.children.map((person) => ({ age: parseNumeric(ageInput(person)) })),
    habits: draft.habits === undefined ? undefined : [...new Set(draft.habits)],
    petStatus: status,
    hasPets: status === "yes" ? true : status === "no" ? false : undefined,
  };
}

export const ResidentsFormSchema = ResidentsDraftSchema.superRefine((draft, ctx) => {
  draft.adults.forEach((person, index) => {
    const input = heightInput(person);
    const value = parseNumeric(input);
    if (input.trim() && (value === undefined || value <= 0 || value > 250)) {
      ctx.addIssue({ code: "custom", path: ["adults", index, "heightInput"], message: "Укажите рост от 1 до 250 см или оставьте поле пустым" });
    }
  });
  draft.children.forEach((person, index) => {
    const input = ageInput(person);
    const value = parseNumeric(input);
    if (input.trim() && (value === undefined || value < 0 || value > 18)) {
      ctx.addIssue({ code: "custom", path: ["children", index, "ageInput"], message: "Укажите возраст от 0 до 18 лет или оставьте поле пустым" });
    }
  });
});

export function residentsSummary(data: ResidentsFormValues) {
  const rows: { label: string; value: string }[] = [];
  const add = (label: string, value?: string) => {
    if (value?.trim()) rows.push({ label, value: value.trim() });
  };
  if (data.adults.length || data.children.length) {
    add("Состав жильцов", `Взрослые: ${data.adults.length}; дети: ${data.children.length}`);
  } else add("Состав жильцов", "Пока не указан");
  if (data.householdPending) add("Состав жильцов", "Может измениться, требуется уточнение");
  data.adults.forEach((person, i) => {
    const gender = person.gender === "male" ? "Мужчина" : person.gender === "female" ? "Женщина" : person.gender;
    const details = [gender, person.height != null && person.height > 0 ? `Рост ${person.height} см` : undefined].filter(Boolean).join(", ");
    if (details) add(`Взрослый ${i + 1}`, details);
  });
  data.children.forEach((person, i) => {
    add(`Ребёнок ${i + 1}`, person.age == null ? "Возраст не указан" : person.age === 0 ? "До года" : `${person.age} лет (возраст)`);
  });
  add("Повседневные занятия", data.habits?.map((habit) => habits[habit]).join("; "));
  add("Пожелания к образу жизни", data.habitNotes);
  add("Хобби и увлечения", data.hobbies);
  add("Доступность и комфорт", data.healthIssues);
  const status = getPetStatus(data);
  if (status) add("Домашние животные", petStatuses[status]);
  if (status === "yes") add("Пожелания для животных", data.petDetails);
  return rows;
}

export function lifestyleTip(data: ResidentsDraft | null): { question: string; explanation: string } {
  if (data?.habits?.includes("work") || data?.habits?.includes("study")) return {
    question: "Где удобно сосредоточиться?",
    explanation: "Вспомните, нужен ли отдельный стол, место для звонков и возможность закрыть дверь во время работы или учёбы.",
  };
  if (data && getPetStatus(data) === "yes") return {
    question: "Где питомец проводит время?",
    explanation: "Подумайте о месте кормления, хранении корма, уборке и спокойном месте для отдыха.",
  };
  if (data?.habits?.includes("guests") || data?.habits?.includes("cooking")) return {
    question: "Как вы проводите время вместе?",
    explanation: "Представьте обычный ужин: сколько человек за столом, кто готовит и что должно быть под рукой?",
  };
  if (data?.habits?.includes("quiet") || data?.habits?.includes("reading") || data?.habits?.includes("music")) return {
    question: "Как вы отдыхаете дома?",
    explanation: "Вспомните любимое занятие и то, какие свет, тишина или место для хранения нужны для него.",
  };
  return { question: "Как проходит ваш обычный день?", explanation: "Вспомните, где вы работаете, отдыхаете, занимаетесь хобби и проводите время вместе. Эти привычки помогут сформулировать пожелания к интерьеру." };
}
