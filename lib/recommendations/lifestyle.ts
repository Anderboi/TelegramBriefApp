import type { ResidentsDraft, Habit } from "../brief-lifestyle.ts";
import type { Recommendation } from "./types.ts";

// Planning prompts, not engineering calculations or normative dimensions.
// 15 cm is a product heuristic for starting a conversation, not a standard.
export const HEIGHT_DIFFERENCE_PROMPT_CM = 15;

function numeric(raw: string | undefined, saved: number | null | undefined, min: number, max: number, legacyZero = false): number | undefined {
  if (raw !== undefined) {
    if (!/^\d+(?:[.,]\d+)?$/.test(raw.trim())) return undefined;
    saved = Number(raw.trim().replace(",", "."));
  } else if (legacyZero && saved === 0) return undefined;
  return typeof saved === "number" && Number.isFinite(saved) && saved >= min && saved <= max ? saved : undefined;
}

export function lifestyleRecommendations(data: ResidentsDraft | null, source: "draft" | "confirmed" = "confirmed"): Recommendation[] {
  if (!data) return [];
  const result: Recommendation[] = [];
  const chosen = new Set(data.habits ?? []);
  const has = (...habits: Habit[]) => habits.every(habit => chosen.has(habit));
  const add = (id: string, category: string, title: string, explanation: string) => result.push({ id, category, title, explanation });
  const heights = data.adults.map(p => numeric(p.heightInput, p.height, Number.MIN_VALUE, 250)).filter((n): n is number => n !== undefined);
  const ages = data.children.map(p => numeric(p.ageInput, p.age, 0, 18, source === "draft")).filter((n): n is number => n !== undefined);
  if (heights.length >= 2 && Math.max(...heights) - Math.min(...heights) >= HEIGHT_DIFFERENCE_PROMPT_CM) {
    add("lifestyle.ergonomics", "Эргономика", "Удобно каждому", "Рост жильцов различается. Обсудите высоту столешницы и раковин с учётом того, кто чаще ими пользуется. Проверьте удобство на макете или в салоне — одного роста недостаточно для расчёта.");
  } else if (heights.length > 0) {
    add("lifestyle.ergonomics", "Эргономика", "Поверхности под ваши привычки", "Указанный рост поможет обсуждать высоту столешницы, раковин и расположение хранения. Уточните удобные размеры на практике с учётом позы и вида работы.");
  }
  if (ages.some(age => age < 7)) {
    add("lifestyle.young-children", "Семья", "Дом для маленьких детей", "Обсудите безопасное хранение бытовой химии, крепление мебели, защиту окон и удобные места для игрушек. Конкретные решения проверяются по возрасту и условиям объекта.");
  }
  if (ages.some(age => age >= 7) || data.children.length > 0 && ages.length < data.children.length) {
    add("lifestyle.children-growth", "Семья", "Интерьер, который растёт вместе с детьми", "Предусмотрите возможность менять мебель, рабочее место и хранение по мере взросления. Уточните возраст и привычки детей до выбора размеров.");
  }
  if (data.healthIssues?.trim()) {
    add("lifestyle.accessibility", "Комфорт", "Удобные ежедневные маршруты", "Обсудите указанные пожелания к доступности: проходы, управление светом, опоры и удобство пользования ванной. Конкретные решения уточняются со специалистом.");
  }
  if (data.householdPending) {
    add("lifestyle.change", "Планирование", "Запас на изменения", "Подумайте, какие комнаты могут менять назначение. Модульное хранение и гибкое размещение мебели помогут адаптировать дом без капитальной переделки.");
  }
  if ((has("work") || has("study")) && has("quiet")) {
    add("lifestyle.focus", "Работа и учёба", "Работа без помех", "Вы выбрали работу или учёбу дома и цените уединение. Рассмотрите отдельное место для звонков, возможность закрыть дверь, локальный свет и розетки рядом с рабочей поверхностью.");
  } else if (has("work") || has("study")) {
    add("lifestyle.focus", "Работа и учёба", "Где удобно сосредоточиться?", "Продумайте рабочее место, свет без бликов на экране, розетки и хранение документов. Если дома несколько человек, обсудите одновременные звонки и учёбу.");
  }
  if (has("cooking", "guests")) {
    add("lifestyle.kitchen", "Кухня и общение", "Готовить и общаться одновременно", "Продумайте связь кухни и стола, свободные проходы, место для сервировки и хранение посуды. Уточните, удобно ли вам готовить при гостях или нужна возможность отделить кухню.");
  } else if (has("cooking")) {
    add("lifestyle.kitchen", "Кухня", "Всё под рукой", "Пройдите мысленно путь от хранения продуктов до приготовления и уборки. Разместите часто используемую технику и посуду рядом с местом использования, предусмотрите свет столешницы.");
  } else if (has("guests")) {
    add("lifestyle.kitchen", "Общение", "Место для гостей", "Уточните обычное число гостей, удобство обеденной зоны, дополнительную посадку и хранение посуды. Не обязательно делать большой стол постоянным центром комнаты.");
  }
  if (has("reading", "music")) {
    add("lifestyle.rest", "Отдых", "Свет, книги и музыка", "Продумайте локальный свет для чтения, доступные полки и место для аудио или инструментов. Если занятия проходят одновременно, проверьте, не мешают ли они друг другу акустически.");
  } else if (has("reading")) {
    add("lifestyle.rest", "Отдых", "Место для чтения", "Найдите удобное место для кресла, направленного света и книг. Важны отсутствие бликов, небольшая поверхность рядом и доступ к розетке.");
  } else if (has("music")) {
    add("lifestyle.rest", "Отдых", "Музыка как часть дома", "Предусмотрите место для аудиосистемы или инструментов, хранение аксессуаров и подключение. Акустический комфорт и звукоизоляцию обсуждайте отдельно.");
  }
  if (has("quiet") && !has("work") && !has("study")) {
    add("lifestyle.privacy", "Приватность", "Возможность побыть одному", "Обсудите место спокойного отдыха, управление светом и возможность отделиться от шумной общей зоны.");
  }
  if (has("sport")) {
    add("lifestyle.sport", "Активность", "Место для движения", "Уточните виды упражнений, свободное пространство, хранение инвентаря и вентиляцию. Подходящее покрытие и допустимые нагрузки проверяйте с учётом объекта.");
  }
  if (data.petStatus === "yes" || data.petStatus === undefined && data.hasPets === true) {
    add("lifestyle.pets", "Домашние животные", "Удобство для питомца и хозяев", "Продумайте место кормления, хранение корма, уборку и спокойное место отдыха. Выбирайте материалы с учётом ухода и реальных условий эксплуатации.");
  }
  return result;
}
