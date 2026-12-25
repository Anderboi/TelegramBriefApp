import type { DemolitionType } from "./schemas.ts";
import type { ObjectDraft } from "./brief-object.ts";

export const changeDecisions = ["change", "keep", "discuss", "unset"] as const;
export type ChangeDecision = typeof changeDecisions[number];
export const partitionStates = ["none", "partial", "built", "unknown", "unset"] as const;
export const partitionLabels = { none: "Нет перегородок", partial: "Часть перегородок возведена", built: "Перегородки возведены", unknown: "Пока не знаю", unset: "Не указано" } as const;
export const occupancyStates = ["yes", "no", "partly", "unknown", "unset"] as const;
export const occupancyLabels = { yes: "Да", no: "Нет", partly: "Частично", unknown: "Пока не знаю", unset: "Не указано" } as const;
const legacyKeys = ["planChange", "entranceDoorChange", "windowsChange", "furnitureDemolition", "isOther"] as const;
export const changeKeys = [...legacyKeys, "preparationChange", "existingFinishChange", "internalDoorsChange"] as const;
export type ChangeKey = typeof changeKeys[number];
export const changeQuestions = {
  planChange: { label: "Планировка", yes: "Рассмотреть изменения", no: "Не планирую менять", note: "planChangeInfo", placeholder: "Какие помещения или связи между ними хотелось бы изменить?" },
  entranceDoorChange: { label: "Входная дверь", yes: "Заменить", no: "Не планирую заменять", note: "enteranceDoorType", placeholder: "Например, нужна лучшая шумоизоляция" },
  windowsChange: { label: "Окна", yes: "Рассмотреть замену", no: "Не планирую заменять", note: "windowsType", placeholder: "Что не устраивает: шум, продувание, открывание?" },
  furnitureDemolition: { label: "Существующая встроенная мебель", yes: "Убрать или заменить", no: "Не планирую убирать", note: "furnitureToDemolish", placeholder: "Какие элементы мебели нужно убрать?" },
  isOther: { label: "Другие существующие элементы", yes: "Изменить или убрать", no: "Не планирую менять", note: "other", placeholder: "Например, старые межкомнатные двери" },
  preparationChange: { label: "Подготовка от застройщика", yes: "Пересмотреть", no: "Постараться сохранить", note: "preparationChangeInfo", placeholder: "Что не устраивает в подготовке стен, пола или потолка?" },
  internalDoorsChange: { label: "Существующие межкомнатные двери", yes: "Заменить", no: "Не планирую заменять", note: "internalDoorsChangeInfo", placeholder: "Какие двери не устраивают и почему?" },
  existingFinishChange: { label: "Существующие покрытия", yes: "Заменить полностью или частично", no: "Постараться сохранить", note: "existingFinishChangeInfo", placeholder: "Какие покрытия стен, пола или потолка хотелось бы заменить?" },
} as const;

export type Condition = NonNullable<ObjectDraft["condition"]>;
export const profiles = {
  bare: { title: "Без отделки", description: "Начните с будущей планировки и уже установленных элементов. Не нужно выбирать технологию строительства.", keys: ["planChange", "entranceDoorChange", "windowsChange"] },
  prepared: { title: "Под чистовую отделку", description: "Уточните, подходит ли подготовка застройщика и нужно ли менять конфигурацию помещений.", keys: ["planChange", "preparationChange", "entranceDoorChange", "windowsChange"] },
  finished: { title: "С готовой отделкой", description: "Определите, какие готовые элементы хочется сохранить, а какие изменить.", keys: ["planChange", "existingFinishChange", "internalDoorsChange", "entranceDoorChange", "windowsChange"] },
  livedIn: { title: "Есть старый ремонт", description: "Начните с того, что неудобно в существующем интерьере, и того, что стоит сохранить.", keys: ["planChange", "existingFinishChange", "furnitureDemolition", "internalDoorsChange", "entranceDoorChange", "windowsChange", "isOther"] },
  unknown: { title: "Состояние пока неизвестно", description: "Укажите только то, что знаете. Состояние конструкций и объём работ можно уточнить с дизайнером.", keys: ["planChange", "entranceDoorChange", "windowsChange", "isOther"] },
} as const satisfies Record<Condition, {title:string;description:string;keys:readonly ChangeKey[]}>;

export function readChangeDecision(data: DemolitionType | null | undefined, key: ChangeKey): ChangeDecision {
  const explicit = data?.changeDecisions?.[key];
  if (explicit) return explicit;
  if (key === "preparationChange" || key === "existingFinishChange" || key === "internalDoorsChange") return "unset";
  return data?.[key] === true ? "change" : data?.[key] === false ? "keep" : "unset";
}
export function planningProfile(condition?: Condition) { return profiles[condition ?? "unknown"]; }
export function hasPriorAnswer(data: DemolitionType | null | undefined, key: ChangeKey): boolean {
  return readChangeDecision(data,key) === "change" || readChangeDecision(data,key) === "discuss" ||
    data?.changeDecisions?.[key] === "keep" || Boolean(data?.[changeQuestions[key].note]?.trim());
}
// Retain explicitly answered or meaningful legacy questions even when the condition changes.
export function visiblePlanningKeys(condition: Condition | undefined, data: DemolitionType | null | undefined): ChangeKey[] {
  const primary: readonly ChangeKey[] = planningProfile(condition).keys;
  return [...primary, ...changeKeys.filter(key => !primary.includes(key) && hasPriorAnswer(data,key))];
}
export function countPlannedChanges(data: DemolitionType | null | undefined): number {
  return changeKeys.filter(key => readChangeDecision(data, key) === "change").length;
}
export function planningSummary(data: DemolitionType) {
  const rows: {label:string;value:string}[] = [];
  if (data.partitionState && data.partitionState !== "unset") rows.push({label:"Существующие перегородки",value:partitionLabels[data.partitionState]});
  for (const key of changeKeys) {
    const q = changeQuestions[key]; const decision = readChangeDecision(data,key);
    if (decision === "unset") continue;
    const text = decision === "change" ? q.yes : decision === "keep" ? q.no : "Обсудить с дизайнером";
    const note = (decision === "change" || decision === "discuss") ? data[q.note]?.trim() : undefined;
    rows.push({label:q.label,value:note ? `${text}. ${note}` : text});
  }
  if (data.occupancyDuringRepair && data.occupancyDuringRepair !== "unset") rows.push({label:"Проживание во время ремонта",value:occupancyLabels[data.occupancyDuringRepair]});
  if (data.preserveNotes?.trim()) rows.push({label:"Что сохранить",value:data.preserveNotes.trim()});
  if (data.conditionNotes?.trim()) rows.push({label:"Уточнения о состоянии объекта",value:data.conditionNotes.trim()});
  return rows;
}
