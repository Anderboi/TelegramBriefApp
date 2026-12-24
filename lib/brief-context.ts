import type { NavigationState } from "./brief-navigation.ts";
import type { BriefDraftValues, BriefSection } from "./store/drafts.ts";

export type ContextMetric = {
  label: string;
  value: number;
  unit?: string;
  draft: boolean;
};

export type BriefContext = {
  metrics: ContextMetric[];
  question: string;
  explanation: string;
};

// A draft takes precedence over the older confirmed snapshot, including empty arrays.
// Only committed-to-form values are counted, never the unsubmitted editor card.
function effective<K extends BriefSection>(state: NavigationState, key: K): {
  value: BriefDraftValues[K] | null;
  draft: boolean;
} {
  const draft = state.drafts[key];
  return draft !== undefined
    ? { value: draft, draft: true }
    : { value: state[key], draft: false };
}

export function getBriefContext(state: NavigationState, step: number): BriefContext | null {
  const metrics: ContextMetric[] = [];
  const add = (label: string, value: number, draft: boolean, unit?: string) => {
    if (Number.isFinite(value) && value >= 0) metrics.push({ label, value, draft, unit });
  };
  const addArea = () => {
    const { value, draft } = effective(state, "commonData");
    if (value && typeof value.area === "number" && value.area > 0) {
      add("Площадь объекта", value.area, draft, "м²");
    }
  };
  switch (step) {
    case 1: {
      addArea();
      return { metrics, question: "Что вы хотите изменить?", explanation: "Подумайте, какие задачи должен решить будущий интерьер. Технические детали можно обсудить с дизайнером позднее." };
    }
    case 2: {
      const { value, draft } = effective(state, "residentsData");
      if (value) {
        add("Взрослых добавлено", value.adults.length, draft);
        add("Детей добавлено", value.children.length, draft);
      }
      return { metrics, question: "Как проходит ваш обычный день?", explanation: "Вспомните, где вы работаете, отдыхаете, занимаетесь хобби и проводите время вместе. Эти привычки помогут сформулировать пожелания к интерьеру." };
    }
    case 3: {
      const { value, draft } = effective(state, "premisesData");
      if (value) add("Названных помещений", value.rooms.filter((room) => room.name.trim().length > 0).length, draft);
      addArea();
      return { metrics, question: "Где будут храниться вещи?", explanation: "Вспомните про сезонную одежду, чемоданы, бытовую технику и хозяйственный инвентарь. Для них стоит предусмотреть место уже при обсуждении планировки." };
    }
    case 4: {
      const { value, draft } = effective(state, "demolitionData");
      if (value) add("Выбрано видов работ", [value.planChange, value.entranceDoorChange, value.windowsChange, value.furnitureDemolition, value.isOther].filter((flag) => flag === true).length, draft);
      return { metrics, question: "Что стоит сохранить?", explanation: "Отметьте не только желаемые изменения, но и то, что вас устраивает в существующем интерьере. Возможность демонтажа и перепланировки проверяется специалистом отдельно." };
    }
    case 5: {
      const { value, draft } = effective(state, "constructionData");
      if (value) add("Позиций отделки", [value.floor, value.ceiling, value.walls].reduce((sum, items) => sum + (items ?? []).filter(Boolean).length, 0), draft);
      return { metrics, question: "Как вы будете ухаживать за интерьером?", explanation: "Учитывайте привычки уборки и использование помещений. Не обязательно выбирать конкретный материал заранее — можно описать желаемые свойства." };
    }
    case 6: {
      const { value, draft } = effective(state, "equipmentData");
      if (value) add("Позиций оборудования", value.rooms.reduce((sum, room) => sum + room.equipment.length, 0), draft);
      return { metrics, question: "Что должно быть под рукой?", explanation: "Подумайте, какими предметами вы пользуетесь ежедневно, а какие вещи уже есть и должны остаться. Список можно дополнить позже." };
    }
    case 7: {
      const { value, draft } = effective(state, "engineeringData");
      if (value) add("Позиций инженерии", [value.heatingSystem, value.warmFloorRooms, value.conditioningSystem, value.purificationSystem, value.electricSystem].reduce((sum, items) => sum + (items?.length ?? 0), 0), draft);
      return { metrics, question: "Что для вас значит комфорт?", explanation: "Опишите пожелания к температуре, воздуху и освещению. Подбор и проверка конкретных инженерных решений выполняются отдельно." };
    }
    default:
      return null;
  }
}
