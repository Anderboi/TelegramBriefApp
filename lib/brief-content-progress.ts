import { readRoomArea, roomAreaError, roomAreaLabel, hasRoomDetails, type RoomDetails } from './room-details.ts';
import { getRoomEquipmentContext } from './brief-room-context.ts';
import { engineeringGroups, engineeringSystemKeys, type EngineeringNeeds, type EngineeringCategory } from './engineering-options.ts';

// The indicator measures themes addressed, NOT completeness of all optional fields.
// Structural read-only inputs accept both saved answers and RHF drafts without a
// dependency on React, Zustand or Zod. No state is written by this module.
type Text = string | undefined;
type Room = { roomId: string; name: string; area?: number; order?: number; equipment?: readonly { id?: string; name: string }[] };
type Person = { height?: number | null; heightInput?: string };
type Child = { age?: number | null; ageInput?: string };
type ObjectAnswers = { objectType?: string; condition?: string; purpose?: string; goal?: string; area?: number; areaInput?: string; areaUnknown?: boolean; budget?: string; budgetAmount?: string; timing?: string; startDate?: string; finalDate?: string };
type ResidentsAnswers = { adults?: readonly Person[]; children?: readonly Child[]; householdPending?: boolean; habits?: readonly string[]; habitNotes?: string; hobbies?: string; healthIssues?: string; petStatus?: string; hasPets?: boolean; petDetails?: string };
type InteriorAnswers = { atmosphere?: readonly string[]; palettes?: readonly string[]; materials?: readonly string[]; likes?: string; dislikes?: string; references?: string; direction?: string; styles?: readonly string[] };
const changeKeys = ['planChange','entranceDoorChange','windowsChange','furnitureDemolition','isOther','preparationChange','existingFinishChange','internalDoorsChange'] as const;
type ChangeKey = typeof changeKeys[number];
type PlanningAnswers = Partial<Record<ChangeKey, boolean>> & { changeDecisions?: Partial<Record<ChangeKey, string>>; partitionState?: string; occupancyDuringRepair?: string; preserveNotes?: string; conditionNotes?: string };
type FinishItem = { type?: string; material?: string };
type FinishAnswers = { floor?: readonly (FinishItem | undefined)[]; ceiling?: readonly (FinishItem | undefined)[]; walls?: readonly (FinishItem | undefined)[]; preferences?: { priorities?: readonly string[]; notes?: string } };
type EquipmentRoom = { room_id: string; room_name?: string; details?: RoomDetails; equipment?: readonly { name: string }[] };
type EngineeringAnswers = Partial<Record<EngineeringCategory, readonly { system: string }[]>> & { needs?: EngineeringNeeds };
type Answers = {
  commonData: ObjectAnswers;
  residentsData: ResidentsAnswers;
  premisesData: { rooms?: readonly Room[] };
  interiorData: InteriorAnswers;
  demolitionData: PlanningAnswers;
  constructionData: FinishAnswers;
  equipmentData: { rooms?: readonly EquipmentRoom[] };
  engineeringData: EngineeringAnswers;
};
export type ContentProgressState = { [K in keyof Answers]?: Answers[K] | null } & { drafts?: Partial<Answers> };
export type TopicStatus = 'answered' | 'clarify' | 'empty';
export type ContentTopic = { id: string; label: string; status: TopicStatus; scope?: string };
export type ContentProgress = { topics: ContentTopic[]; total: number; addressed: number; answered: number; clarify: number; empty: number };
const text = (v: Text) => Boolean(v?.trim());
const anyText = (...values: Text[]) => values.some(text);
const selected = (values?: readonly string[]) => Boolean(values?.some(text));
const status = (hasAnswer: boolean): TopicStatus => hasAnswer ? 'answered' : 'empty';
const choice = (v?: string): TopicStatus => !v || v === 'unset' ? 'empty' : v === 'unknown' || v === 'discuss' ? 'clarify' : 'answered';
function effective<K extends keyof Answers>(state: ContentProgressState, key: K): Answers[K] | undefined {
  return state.drafts?.[key] ?? state[key] ?? undefined;
}
function areaStatus(v?: ObjectAnswers): TopicStatus {
  if (v?.areaUnknown) return 'clarify';
  if (v?.areaInput !== undefined) return !text(v.areaInput) ? 'empty' : readRoomArea(v.areaInput) !== undefined ? 'answered' : 'clarify';
  return v?.area === undefined ? 'empty' : Number.isFinite(v.area) && v.area > 0 ? 'answered' : 'clarify';
}
function budgetStatus(v?: ObjectAnswers): TopicStatus {
  if (v?.budget !== 'amount') return choice(v?.budget);
  const digits = v.budgetAmount?.trim().replace(/[ \u00a0\u202f]/g, '');
  return digits && /^\d+$/.test(digits) && Number.isSafeInteger(Number(digits)) && Number(digits) > 0 ? 'answered' : 'clarify';
}
function validDate(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const time = Date.parse(v);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === v;
}
function timingStatus(v?: ObjectAnswers): TopicStatus {
  const dates = [v?.startDate, v?.finalDate].filter((date): date is string => text(date));
  if (dates.some(date => !validDate(date)) || (v?.startDate && v.finalDate && v.finalDate < v.startDate)) return 'clarify';
  return status(Boolean(dates.length) || text(v?.timing));
}
function householdStatus(v?: ResidentsAnswers): TopicStatus {
  if (v?.householdPending) return 'clarify';
  const adults = v?.adults ?? [], children = v?.children ?? [];
  const invalidAdult = adults.some(person => {
    if (person.heightInput !== undefined) {
      const raw = person.heightInput.trim(), value = Number(raw.replace(',', '.'));
      return Boolean(raw) && (!/^\d+(?:[.,]\d+)?$/.test(raw) || !Number.isFinite(value) || value <= 0 || value > 250);
    }
    return person.height != null && person.height !== 0 && (!Number.isFinite(person.height) || person.height < 0 || person.height > 250);
  });
  const invalidChild = children.some(person => {
    if (person.ageInput !== undefined) {
      const raw = person.ageInput.trim();
      return Boolean(raw) && (!/^\d+(?:[.,]\d+)?$/.test(raw) || Number(raw.replace(',', '.')) > 18);
    }
    return person.age != null && (!Number.isFinite(person.age) || person.age < 0 || person.age > 18);
  });
  if (invalidAdult || invalidChild) return 'clarify';
  return status(adults.length + children.length > 0);
}
function decision(v: PlanningAnswers | undefined, key: ChangeKey): TopicStatus {
  const explicit = v?.changeDecisions?.[key];
  if (explicit !== undefined) return choice(explicit);
  return status(typeof v?.[key] === 'boolean');
}
function combine(statuses: readonly TopicStatus[]): TopicStatus {
  return statuses.includes('clarify') ? 'clarify' : statuses.includes('answered') ? 'answered' : 'empty';
}
export function summarizeContentTopics(topics: ContentTopic[]): ContentProgress {
  const answered = topics.filter(t => t.status === 'answered').length;
  const clarify = topics.filter(t => t.status === 'clarify').length;
  return { topics, total: topics.length, addressed: answered + clarify, answered, clarify, empty: topics.length - answered - clarify };
}

export function getContentProgress(state: ContentProgressState, step: number): ContentProgress {
  const topics: ContentTopic[] = [];
  const add = (id: string, label: string, s: TopicStatus, scope?: string) => topics.push({ id, label, status: s, ...(scope ? { scope } : {}) });
  const rooms = effective(state, 'premisesData')?.rooms ?? [];
  switch (step) {
    case 1: {
      const v = effective(state, 'commonData');
      add('object.type', 'Тип жилья', choice(v?.objectType));
      add('object.condition', 'Состояние объекта', choice(v?.condition));
      add('object.area', 'Площадь', areaStatus(v));
      add('object.purpose', 'Назначение и цель', v?.purpose === 'unknown' ? 'clarify' : status(text(v?.purpose) || text(v?.goal)));
      add('object.budget', 'Бюджет', budgetStatus(v));
      add('object.timing', 'Сроки', timingStatus(v));
      break;
    }
    case 2: {
      const v = effective(state, 'residentsData');
      const pet = v?.petStatus ?? (v?.hasPets === true ? 'yes' : v?.hasPets === false ? 'no' : undefined);
      add('life.household', 'Состав жильцов', householdStatus(v));
      add('life.habits', 'Повседневные занятия', status(selected(v?.habits)));
      add('life.comfort', 'Привычки, увлечения и комфорт', status(anyText(v?.habitNotes, v?.hobbies, v?.healthIssues)));
      add('life.pets', 'Домашние животные', choice(pet));
      break;
    }
    case 3: {
      const named = rooms.filter(room => text(room.name));
      add('rooms.list', 'Перечень помещений', named.length === 0 ? 'empty' : named.length < rooms.length ? 'clarify' : 'answered');
      break;
    }
    case 4: {
      const v = effective(state, 'interiorData');
      add('interior.atmosphere', 'Атмосфера', status(selected(v?.atmosphere)));
      add('interior.colors', 'Цветовые предпочтения', status(selected(v?.palettes)));
      add('interior.materials', 'Материалы и фактуры', status(selected(v?.materials)));
      add('interior.wishes', 'Пожелания и референсы', status(anyText(v?.likes, v?.dislikes, v?.references) || selected(v?.styles) || text(v?.direction)));
      break;
    }
    case 5: {
      const v = effective(state, 'demolitionData');
      const condition = effective(state, 'commonData')?.condition;
      add('plan.layout', 'Планировка', decision(v, 'planChange'));
      add('plan.elements', 'Существующие элементы', combine(changeKeys.filter(key => key !== 'planChange').map(key => decision(v,key))));
      if (condition === 'bare' || choice(v?.partitionState) !== 'empty') add('plan.partitions', 'Существующие перегородки', choice(v?.partitionState));
      if (condition === 'livedIn' || choice(v?.occupancyDuringRepair) !== 'empty') add('plan.occupancy', 'Проживание во время ремонта', choice(v?.occupancyDuringRepair));
      add('plan.preserve', 'Что сохранить и уточнения', status(anyText(v?.preserveNotes, v?.conditionNotes)));
      break;
    }
    case 6: {
      const v = effective(state, 'constructionData');
      const hasFinish = (items?: readonly (FinishItem | undefined)[]) => Boolean(items?.some(item => item && anyText(item.type,item.material)));
      add('finish.preferences', 'Приоритеты и пожелания', status(selected(v?.preferences?.priorities) || text(v?.preferences?.notes)));
      add('finish.floor', 'Пол', status(hasFinish(v?.floor)));
      add('finish.walls', 'Стены', status(hasFinish(v?.walls)));
      add('finish.ceiling', 'Потолок', status(hasFinish(v?.ceiling)));
      break;
    }
    case 7: {
      const groups = effective(state, 'equipmentData')?.rooms ?? [];
      const active = rooms.filter(room => text(room.name));
      const activeIds = new Set(rooms.map(room => room.roomId));
      active.forEach((room, index) => {
        const { details: d, equipment } = getRoomEquipmentContext(room, groups);
        const scope = `${room.order ?? index + 1}. ${room.name.trim()}`;
        const prefix = `room.${room.roomId}`;
        add(`${prefix}.area`, 'Площадь', roomAreaError(d) ? 'clarify' : status(Boolean(roomAreaLabel(d,room.area))), scope);
        add(`${prefix}.scenarios`, 'Сценарии использования', status(selected(d?.scenarios)), scope);
        add(`${prefix}.storage`, 'Хранение', status(selected(d?.storage)), scope);
        add(`${prefix}.items`, 'Предметы и пожелания', status(equipment.some(item => text(item.name)) || anyText(d?.existing,d?.notes)), scope);
      });
      // A removed room's data is still saved, but not an answer for an active room.
      if (groups.some(g => !activeIds.has(g.room_id) && (hasRoomDetails(g.details) || g.equipment?.some(item => text(item.name))))) {
        add('room.unresolved', 'Пожелания к прежним помещениям', 'clarify');
      }
      break;
    }
    case 8: {
      const v = effective(state, 'engineeringData');
      const choices = new Set(v?.needs?.selected ?? []);
      for (const group of engineeringGroups) add(`engineering.${group.id}`,group.label,status(group.items.some(item => choices.has(item.id))));
      add('engineering.notes','Дополнительные пожелания',status(text(v?.needs?.notes)));
      add('engineering.systems','Конкретные системы',status(engineeringSystemKeys.some(key => v?.[key]?.some(item => text(item.system)))));
      break;
    }
  }
  return summarizeContentTopics(topics);
}
