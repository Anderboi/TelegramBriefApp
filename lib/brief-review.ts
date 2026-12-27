import { getContentProgress, type ContentProgressState, type ContentTopic } from './brief-content-progress.ts';
import { hasRoomDetails, roomDetailSummary, type RoomDetails } from './room-details.ts';
import { engineeringSystemKeys, type EngineeringCategory, type EngineeringNeeds } from './engineering-options.ts';

export const REVIEW_SECTIONS = ['Объект', 'Образ жизни', 'Помещения', 'Образ интерьера', 'Планировка и демонтаж', 'Отделка', 'Наполнение', 'Инженерия'] as const;
export type ReviewDetail = { label: string; value: string; kind?: 'url' };
export type ReviewRow = { label: string; value: string; equipmentDetails?: ReviewDetail[] };
export type ReviewGroup = { id: string; title?: string; rows: ReviewRow[] };
export type ReviewIssue = { id: string; step: number; title: string; detail?: string };
export type ReviewSection = { step: number; title: string; groups: ReviewGroup[]; emptyTopics: ContentTopic[]; answered: number; total: number; clarify: number };
type Equipment = { id: string; name: string; room_id?: string; category?: string; quantity?: number; manufacturer?: string; price?: number; url?: string; description?: string };
type Room = { roomId: string; name: string; order?: number; area?: number; equipment?: readonly Equipment[] };
type Finish = { type: string; material: string; rooms: readonly string[] };
type System = { id: number; system: string; rooms: readonly string[] };
type EquipmentRoom = { room_id: string; room_name: string; equipment: readonly Equipment[]; details?: RoomDetails };
export type ReviewState = Omit<ContentProgressState, 'premisesData' | 'constructionData' | 'equipmentData' | 'engineeringData'> & {
  premisesData?: { rooms?: readonly Room[] } | null;
  constructionData?: { floor?: readonly (Finish | undefined)[]; walls?: readonly (Finish | undefined)[]; ceiling?: readonly (Finish | undefined)[]; preferences?: { priorities?: readonly string[]; notes?: string } } | null;
  equipmentData?: { rooms?: readonly EquipmentRoom[] } | null;
  engineeringData?: (Partial<Record<EngineeringCategory, readonly System[]>> & { needs?: EngineeringNeeds }) | null;
};
// The existing section summary helpers supply their own domain labels and privacy rules.
// Keeping that adapter outside this pure module permits local tests without React/Zod.
export type ReviewRows = Partial<Record<1 | 2 | 4 | 5 | 6 | 8, readonly ReviewRow[]>>;
export type BriefReview = { sections: ReviewSection[]; questions: ReviewIssue[]; links: ReviewIssue[]; answered: number; total: number; empty: number };
const text = (value?: string) => value?.trim() ?? '';
const format = (n: number) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 8 }).format(n);
const systemLabels: Record<EngineeringCategory, string> = { heatingSystem: 'Отопление', warmFloorRooms: 'Тёплый пол', conditioningSystem: 'Кондиционирование и вентиляция', purificationSystem: 'Водоочистка и водоснабжение', electricSystem: 'Электрооборудование и умный дом' };
const finishLabels = { floor: 'Пол', walls: 'Стены', ceiling: 'Потолок' } as const;
const row = (label: string, value: string): ReviewRow => ({ label, value });
const group = (id: string, title: string | undefined, rows: readonly ReviewRow[]): ReviewGroup => ({ id, title, rows: [...rows] });
function equipmentRow(item: Equipment): ReviewRow {
  const details: ReviewDetail[] = [
    { label: 'Категория', value: text(item.category) },
    { label: 'Количество', value: typeof item.quantity === 'number' && Number.isFinite(item.quantity) && item.quantity > 0 ? `${format(item.quantity)} шт.` : '' },
    { label: 'Производитель', value: text(item.manufacturer) },
    { label: 'Стоимость', value: typeof item.price === 'number' && Number.isFinite(item.price) && item.price >= 0 ? `${format(item.price)} ₽` : '' },
    { label: 'Ссылка', value: text(item.url), kind: 'url' },
    { label: 'Описание', value: text(item.description) },
  ];
  const equipmentDetails = details.filter(detail => Boolean(detail.value));
  return { ...row(text(item.name) || 'Предмет без названия', equipmentDetails.map(detail => detail.value).join(' · ') || 'Подробности не указаны'), equipmentDetails };
}

/** Read-only confirmed snapshot; navigation/storage guards remain the caller's responsibility. */
export function buildBriefReview(state: ReviewState, supplied: ReviewRows = {}, planningQuestions: readonly ReviewIssue[] = []): BriefReview {
  const confirmed = { ...state, drafts: undefined };
  const rooms = (confirmed.premisesData?.rooms ?? []).filter(room => text(room.name));
  const active = new Map(rooms.map((room, index) => [room.roomId, { room, label: `${room.order ?? index + 1}. ${room.name.trim()}` }]));
  const links: ReviewIssue[] = [];
  const questions: ReviewIssue[] = [];
  const seenLinks = new Set<string>();
  const addLink = (issue: ReviewIssue) => { if (!seenLinks.has(issue.id)) { seenLinks.add(issue.id); links.push(issue); } };
  const refLabel = (ref: string) => active.get(ref)?.label ?? (ref.startsWith('unresolved:') ? text(ref.slice('unresolved:'.length)) || 'Неуказанное помещение' : 'Помещение не найдено');
  function checkRefs(step: number, id: string, title: string, refs: readonly string[]) {
    const missing = [...new Set(refs)].filter(ref => !active.has(ref));
    if (!refs.length) addLink({ id: `${id}.unassigned`, step, title, detail: 'Не выбраны помещения. Уточните область применения.' });
    if (missing.length) addLink({ id: `${id}.unresolved`, step, title, detail: `Требуется уточнить связь: ${missing.map(refLabel).join('; ')}` });
    return refs.length ? [...new Set(refs)].map(ref => active.has(ref) ? refLabel(ref) : `Требуется уточнить: ${refLabel(ref)}`).join('; ') : 'Помещения не указаны';
  }
  const byStep: ReviewGroup[][] = Array.from({ length: REVIEW_SECTIONS.length }, () => []);
  for (const step of [1, 2, 4, 5, 6, 8] as const) {
    const rows = supplied[step] ?? [];
    if (rows.length) byStep[step - 1].push(group(`section.${step}`, step === 6 ? 'Приоритеты и пожелания' : step === 8 ? 'Пожелания к комфорту' : undefined, rows));
  }
  if (rooms.length) byStep[2].push(group('rooms', undefined, rooms.map(room => row(active.get(room.roomId)!.label, typeof room.area === 'number' && Number.isFinite(room.area) && room.area > 0 ? `${format(room.area)} м²` : 'В списке помещений'))));
  for (const key of ['floor', 'walls', 'ceiling'] as const) {
    const rows: ReviewRow[] = [];
    (confirmed.constructionData?.[key] ?? []).forEach((item, index) => {
      if (!item) return;
      const title = [text(item.type), text(item.material)].filter(Boolean).join(' · ') || 'Материал не указан';
      rows.push(row(title, checkRefs(6, `finish.${key}.${index}`, `${finishLabels[key]}: ${title}`, item.rooms)));
    });
    if (rows.length) byStep[5].push(group(`finish.${key}`, finishLabels[key], rows));
  }
  const equipmentGroups = confirmed.equipmentData?.rooms ?? [];
  for (const room of rooms) {
    const matches = equipmentGroups.filter(g => g.room_id === room.roomId);
    const details = matches.find(g => g.details !== undefined)?.details;
    const items = matches.flatMap(g => g.equipment);
    const ids = new Set(items.map(item => item.id));
    // Old portable files can carry items inside premises. Review unique legacy items too.
    const legacy = (room.equipment ?? []).filter(item => !ids.has(item.id));
    const rows = [...roomDetailSummary(details, room.area), ...items.map(equipmentRow), ...legacy.map(equipmentRow)];
    byStep[6].push(group(`room.${room.roomId}`, active.get(room.roomId)!.label, rows));
  }
  equipmentGroups.forEach((g, index) => {
    if (active.has(g.room_id) || (!g.equipment.length && !hasRoomDetails(g.details))) return;
    const title = `Прежнее помещение: ${text(g.room_name) || refLabel(g.room_id)}`;
    addLink({ id: `equipment.orphan.${index}`, step: 7, title, detail: 'Сохранённые предметы или пожелания требуют уточнения. Ничего не удалено.' });
    byStep[6].push(group(`equipment.orphan.${index}`, title, [...roomDetailSummary(g.details), ...g.equipment.map(equipmentRow)]));
  });
  for (const key of engineeringSystemKeys) {
    const rows = (confirmed.engineeringData?.[key] ?? []).map((item, index) => {
      const title = text(item.system) || 'Система не указана';
      return row(title, checkRefs(8, `engineering.${key}.${index}`, `${systemLabels[key]}: ${title}`, item.rooms));
    });
    if (rows.length) byStep[7].push(group(`engineering.${key}`, systemLabels[key], rows));
  }
  const sections = REVIEW_SECTIONS.map((title, index): ReviewSection => {
    const step = index + 1;
    const progress = getContentProgress(confirmed, step);
    for (const topic of progress.topics.filter(t => t.status === 'clarify')) {
      // Orphans are listed individually in links; explicit planning decisions can be more specific than the aggregate topic.
      if (topic.id === 'room.unresolved' || (planningQuestions.length && (topic.id === 'plan.layout' || topic.id === 'plan.elements'))) continue;
      questions.push({ id: topic.id, step, title: topic.scope ? `${topic.scope}: ${topic.label}` : topic.label });
    }
    return { step, title, groups: byStep[index], emptyTopics: progress.topics.filter(t => t.status === 'empty'), answered: progress.answered, total: progress.total, clarify: progress.clarify };
  });
  questions.push(...planningQuestions);
  questions.sort((a, b) => a.step - b.step);
  return { sections, questions, links, answered: sections.reduce((n,s) => n+s.answered, 0), total: sections.reduce((n,s) => n+s.total, 0), empty: sections.reduce((n,s) => n+s.emptyTopics.length, 0) };
}

/** A review edit may return directly only when all existing guards allow export. */
export function reviewNextStep(step: number, returnToReview: boolean, canExport: boolean): number {
  return returnToReview && canExport ? REVIEW_SECTIONS.length + 1 : step + 1;
}
