import { getContentProgress, type ContentProgressState } from './brief-content-progress.ts';

const sections = ['commonData', 'residentsData', 'premisesData', 'interiorData', 'demolitionData', 'constructionData', 'equipmentData', 'engineeringData'] as const;
const titles = ['Объект', 'Образ жизни', 'Помещения', 'Образ интерьера', 'Планировка и демонтаж', 'Отделка', 'Наполнение', 'Инженерия'] as const;

type Insight = { title: string; text: string };
export type SectionRecap = {
  step: number;
  nextStep: number;
  title: string;
  answered: number;
  clarify: number;
  total: number;
  themes: string[];
  additionalThemes: number;
  insight: Insight;
};
type RecapState = ContentProgressState & { editorDraft?: unknown };

// Connect the previous answer to the upcoming task, not to a guessed solution.
// All inputs are confirmed snapshots; suggestions are never written into the brief.
function insight(state: ContentProgressState, step: number): Insight {
  switch (step) {
    case 1: {
      const object = state.commonData;
      if (object?.purpose === 'rent') return { title: 'Образ жизни будущих жильцов', text: 'Если конкретные жильцы пока неизвестны, опишите предполагаемые сценарии использования. Не нужно придумывать их личные данные.' };
      if (object?.purpose === 'sale') return { title: 'Будущие жильцы', text: 'Если будущие жильцы ещё неизвестны, можно оставить личные предпочтения открытыми и описать предполагаемое использование жилья.' };
      return { title: 'От характеристик жилья к привычкам', text: 'В следующем разделе вспомните обычное утро, рабочий день и вечер дома. Так площадь и назначение жилья превращаются в функциональные требования.' };
    }
    case 2: {
      const life = state.residentsData;
      const habits = new Set(life?.habits ?? []);
      if (habits.has('work') || habits.has('study')) return { title: 'Рабочее место не обязательно требует кабинета', text: 'Вы указали работу или учёбу дома. При составлении перечня помещений подумайте, где будет удобно сосредоточиться: в отдельной комнате или в части другого помещения.' };
      const pet = life?.petStatus ?? (life?.hasPets === true ? 'yes' : undefined);
      if (pet === 'yes') return { title: 'У питомца тоже есть ежедневный маршрут', text: 'При выборе помещений учтите место кормления, отдыха и хранения принадлежностей. Отдельная комната для этого не обязательна.' };
      if (habits.has('cooking') && habits.has('guests')) return { title: 'Готовка и общение могут быть связаны', text: 'Вы отметили готовку и приём гостей. Подумайте, как будут связаны кухня и место для совместных приёмов пищи.' };
      if (habits.has('reading') || habits.has('music')) return { title: 'Отдых — самостоятельная функция', text: 'Вы отметили чтение или музыку. Подумайте, в каком помещении удобно заниматься этим и нужно ли отделять эту зону от других занятий.' };
      return { title: 'Не только названия комнат', text: 'Составляя перечень помещений, вспомните, где будете заниматься бытовыми делами, хранить вещи и отдыхать. Несколько функций могут сочетаться в одной комнате.' };
    }
    case 3: {
      const rooms = state.premisesData?.rooms?.filter(room => room.name.trim()) ?? [];
      if (rooms.some(room => /кухн/i.test(room.name) && /гостин|столов/i.test(room.name))) return { title: 'Единый образ для общего пространства', text: 'Вы указали объединённое пространство. При выборе атмосферы и материалов подумайте, что должно связывать его разные функциональные зоны.' };
      return { title: 'Образ интерьера начинается с ощущений', text: 'Не обязательно знать названия стилей. Вспомните, какое пространство кажется вам уютным, спокойным или удобным.' };
    }
    case 4: {
      const interior = state.interiorData;
      if (interior?.references?.trim()) return { title: 'Референс — не готовая планировка', text: 'Вы добавили референсы. Отметьте для себя, что именно нравится в примерах, а возможность перенести пространственное решение в ваш объект обсудите со специалистом.' };
      if (interior?.materials?.length || interior?.palettes?.length) return { title: 'Предпочтения и существующий объект', text: 'Цвета и материалы помогают определить направление проекта. На следующем этапе отдельно решите, какие существующие элементы хочется сохранить или изменить.' };
      return { title: 'Не всё нужно менять', text: 'Планировку и существующие элементы стоит рассматривать отдельно от визуального образа. Сначала опишите неудобства, которые хотите устранить.' };
    }
    case 5: {
      const plan = state.demolitionData;
      if (plan?.preserveNotes?.trim()) return { title: 'Сохранённые элементы задают условия', text: 'Вы описали, что важно сохранить. При выборе отделки учтите совместимость новых материалов с существующими поверхностями и деталями.' };
      const change = plan?.changeDecisions?.planChange ?? (plan?.planChange === true ? 'change' : undefined);
      if (change === 'change' || change === 'discuss') return { title: 'Отделка зависит от планировки', text: 'Вопрос изменений планировки открыт для проектирования. Выберите желаемые свойства отделки сейчас, а конкретные объёмы и стыки материалов уточните после проверки решения.' };
      return { title: 'Сначала свойства отделки', text: 'В следующем разделе можно указать, что важнее в ежедневной эксплуатации: уход, долговечность или ощущения от материалов. Конкретный материал выбирать необязательно.' };
    }
    case 6: {
      const priorities = new Set(state.constructionData?.preferences?.priorities ?? []);
      if (priorities.has('easyCare')) return { title: 'Простой уход зависит и от наполнения', text: 'Вы выбрали простой уход. При описании хранения и мебели подумайте о доступе для уборки и месте для уборочного инвентаря.' };
      if (priorities.has('durability')) return { title: 'Износ зависит от сценариев', text: 'Вы выбрали износостойкость. В следующем разделе отметьте, какие помещения будут использоваться интенсивнее и для каких занятий.' };
      if (priorities.has('quiet')) return { title: 'Акустический комфорт связан с занятиями', text: 'Вы выбрали акустический комфорт. При описании помещений отметьте, где нужна тишина, а где будут музыка, разговоры или техника.' };
      return { title: 'От отделки к ежедневным действиям', text: 'Теперь можно уточнить, как будет использоваться каждое помещение, какие вещи должны быть под рукой и что нужно хранить.' };
    }
    case 7: {
      const active = new Set((state.premisesData?.rooms ?? []).filter(room => room.name.trim()).map(room => room.roomId));
      const groups = (state.equipmentData?.rooms ?? []).filter(group => active.has(group.room_id));
      const names = groups.flatMap(group => (group.equipment ?? []).map(item => item.name.toLocaleLowerCase('ru-RU')));
      const scenarios = new Set(groups.flatMap(group => group.details?.scenarios ?? []));
      if (scenarios.has('Кофе и чай') || names.some(name => /кофемашин|кофемолк/.test(name))) return { title: 'Кофейная зона влияет на подключения', text: 'В наполнении указаны кофе и чай или кофейная техника. В инженерии уточните удобное питание приборов и необходимость подключения воды для выбранной модели.' };
      if (names.some(name => /стиральн|сушильн.*машин/.test(name)) || scenarios.has('Стирка и сушка')) return { title: 'Техника требует места для обслуживания', text: 'Вы описали стирку или сушку. В инженерии уточните подключения, доступ для обслуживания и пожелания к защите от протечек.' };
      if (names.some(name => /телевизор|проектор|акустическ/.test(name)) || scenarios.has('Кино и ТВ')) return { title: 'Мультимедиа лучше продумать заранее', text: 'Вы указали соответствующую технику или сценарий. Обсудите в инженерии места подключения, управление светом и расположение кабелей.' };
      return { title: 'Инженерия следует за наполнением', text: 'В следующем разделе сопоставьте сценарии жизни и предметы с пожеланиями к свету, воздуху, воде и подключениям. Технические решения проверит специалист.' };
    }
    default:
      return { title: 'Перед подготовкой документа', text: 'Проверьте сформулированные пожелания и вопросы, которые ещё нужно обсудить. Подтверждение разделов не означает, что все технические решения проверены.' };
  }
}

/** Only a successfully confirmed forward transition is eligible for a recap. */
export function buildSectionRecap(state: RecapState, step: number, nextStep: number): SectionRecap | null {
  if (!Number.isInteger(step) || step < 1 || step > sections.length || nextStep !== step + 1 || state.editorDraft != null) return null;
  const section = sections[step - 1];
  if (state[section] == null || state.drafts?.[section] !== undefined) return null;
  // Do not interpret pending answers elsewhere as confirmed achievements.
  const confirmed = { ...state, drafts: undefined };
  const progress = getContentProgress(confirmed, step);
  const answered = progress.topics.filter(topic => topic.status === 'answered');
  const themes = answered.slice(0, 3).map(topic => topic.scope ? `${topic.scope}: ${topic.label}` : topic.label);
  return {
    step, nextStep, title: titles[step - 1], answered: progress.answered,
    clarify: progress.clarify, total: progress.total, themes,
    additionalThemes: answered.length - themes.length,
    insight: insight(confirmed, step),
  };
}
