import { readArea, readBudget } from "./brief-object.ts";
import { interiorSummary } from "./interior-options.ts";
import { lifestyleTip } from "./brief-lifestyle.ts";
import { countPlannedChanges } from "./planning-options.ts";
import { hasRoomDetails } from "./room-details.ts";
import type { NavigationState } from "./brief-navigation.ts";
import type { BriefSection } from "./store/drafts.ts";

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
function effective<K extends BriefSection>(state: NavigationState, key: K) {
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
    const area = value && readArea(value);
    if (area && area > 0) {
      add("Площадь объекта", area, draft, "м²");
    }
  };
  switch (step) {
    case 1: {
      addArea();
      const { value, draft } = effective(state, "commonData");
      const amount = value?.budget === "amount" && readBudget(value.budgetAmount);
      if (amount) add("Ориентир по бюджету", amount, draft, "₽");
      if (value?.purpose === "rent") return {
        metrics, question: "Что придётся часто менять?",
        explanation: "Для квартиры в аренду полезно заранее подумать, какие чехлы можно стирать и какие детали мебели легко заменить.",
      };
      if (value?.condition === "livedIn") return {
        metrics, question: "Что хочется оставить?",
        explanation: "Вспомните, что вам уже удобно. Например, любимый стол или удачное расположение шкафа можно сохранить и после ремонта.",
      };
      if (value?.condition === "prepared" || value?.condition === "unknown") return {
        metrics, question: "Какие работы уже выполнены?",
        explanation: "В описании отделки от застройщика можно проверить, выровнены ли стены, есть ли стяжка и где выведены розетки.",
      };
      if (value?.objectType === "house" || value?.objectType === "townhouse") return {
        metrics, question: "Как вы заходите в дом?",
        explanation: "Представьте, что вы вернулись с прогулки в дождь. Где оставить мокрую обувь и высушить куртки? Если есть питомец, продумайте уход за ним после прогулки.",
      };
      return { metrics, question: "Что хочется упростить?", explanation: "Вспомните один неудобный момент за день. Например, утром всем одновременно нужна ванная. Так дизайнеру будет проще понять задачу." };
    }
    case 2: {
      const { value, draft } = effective(state, "residentsData");
      if (value) {
        add("Взрослые", value.adults.length, draft);
        add("Дети", value.children.length, draft);
      }
      return { metrics, ...lifestyleTip(value) };
    }
    case 3: {
      const { value, draft } = effective(state, "premisesData");
      if (value) add("Названных помещений", value.rooms.filter((room) => room.name.trim().length > 0).length, draft);
      addArea();
      return { metrics, question: "Где будут храниться вещи?", explanation: "Вспомните про сезонную одежду, чемоданы, бытовую технику и хозяйственный инвентарь. Для них стоит предусмотреть место уже при обсуждении планировки." };
    }
    case 4: {
      const { value, draft } = effective(state, "interiorData");
      if (value) add("Пунктов с ответом", interiorSummary(value).length, draft);
      return { metrics, question: "Что именно вам нравится?", explanation: "Не обязательно знать название стиля. Вспомните любимые цвета, ощущения от материалов, свет и детали знакомых интерьеров." };
    }
    case 5: {
      const { value, draft } = effective(state, "demolitionData");
      if (value) add("Планируемые изменения", countPlannedChanges(value), draft);
      return { metrics, question: "Что важно сохранить?", explanation: "Опишите существующие элементы и неудобства. Возможность перепланировки и демонтажа проверяет специалист." };
    }
    case 6: {
      const { value, draft } = effective(state, "constructionData");
      if (value) add("Позиций отделки", [value.floor, value.ceiling, value.walls].reduce((sum, items) => sum + (items ?? []).filter(Boolean).length, 0), draft);
      return { metrics, question: "Как вы будете ухаживать за интерьером?", explanation: "Учитывайте привычки уборки и использование помещений. Не обязательно выбирать конкретный материал заранее — можно описать желаемые свойства." };
    }
    case 7: {
      const { value, draft } = effective(state, "equipmentData");
      if (value) {
        add("Позиций оборудования", value.rooms.reduce((sum, room) => sum + room.equipment.length, 0), draft);
        add("Помещений с пожеланиями", value.rooms.filter(room => hasRoomDetails(room.details)).length, draft);
      }
      return { metrics, question: "Что должно быть под рукой?", explanation: "Подумайте, какими предметами вы пользуетесь ежедневно, а какие вещи уже есть и должны остаться. Список можно дополнить позже." };
    }
    case 8: {
      const { value, draft } = effective(state, "engineeringData");
      if (value) {
        add("Позиций инженерии", [value.heatingSystem, value.warmFloorRooms, value.conditioningSystem, value.purificationSystem, value.electricSystem].reduce((sum, items) => sum + (items?.length ?? 0), 0), draft);
        const count = new Set(value.needs?.selected ?? []).size;
        if (count) add("Пожеланий к комфорту", count, draft);
      }
      return { metrics, question: "Что для вас значит комфорт?", explanation: "Опишите пожелания к температуре, воздуху и освещению. Подбор и проверка конкретных инженерных решений выполняются отдельно." };
    }
    default:
      return null;
  }
}
