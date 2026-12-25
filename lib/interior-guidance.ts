import { atmosphere, palettes, materials, type InteriorAnswers } from "./interior-options.ts";

export type InteriorGroupKey = "atmosphere" | "palettes" | "materials";
export type InteriorHint = { key: string; label: string; explanation: string };

// Conceptual effects, not a specification. Actual perception depends on the
// object, daylight, scale, samples and combinations of materials.
const atmosphereHints = {
  calm: "Цельные поверхности, умеренный контраст и повторение материалов могут уменьшить визуальный шум. Спокойный интерьер не обязательно светлый или однотонный.",
  cozy: "Тактильные поверхности, локальный мягкий свет и удобные места для отдыха могут сделать пространство более камерным и тёплым по ощущению.",
  airy: "Свободные проходы, меньше визуальных преград и доступ дневного света могут усилить ощущение открытости. Важно сохранить нужное хранение.",
  expressive: "Выразительные предметы, фактуры или цветовые акценты могут создавать характер. Полезно определить, что будет главным, а что — фоном.",
  strict: "Ясная геометрия и согласованные детали могут сделать интерьер собранным. Лаконичность не означает отсутствие личных вещей или удобного хранения.",
  livedIn: "Книги, искусство, любимые предметы и открытые полки могут добавлять индивидуальность. Стоит предусмотреть удобное место для них и уход.",
} satisfies Record<keyof typeof atmosphere, string>;
const paletteHints = {
  light: "Светлые поверхности обычно отражают больше света и могут усиливать ощущение открытости. Восприятие зависит от освещения и соседних оттенков.",
  warm: "Тёплые оттенки могут создавать ощущение мягкости и уюта. При вечернем освещении некоторые из них выглядят насыщеннее, поэтому полезны реальные образцы.",
  cool: "Холодные оттенки могут придавать пространству ощущение свежести и сдержанности. Важно проверить их при дневном и искусственном свете.",
  dark: "Тёмные поверхности могут создавать глубину и камерность. Продуманный свет помогает сохранить читаемость деталей и комфорт в использовании.",
  muted: "Приглушённые цвета снижают цветовую интенсивность и могут образовать спокойный фон для фактур и предметов. Это не обязательно только серые или бежевые тона.",
  contrast: "Контраст помогает выделить объёмы, границы и важные предметы. Если акцентов много, композиция может казаться активнее; полезно определить их иерархию.",
  accents: "Насыщенные акценты могут задавать характер и направлять внимание. Их масштаб и расположение лучше подобрать вместе с основной палитрой.",
} satisfies Record<keyof typeof palettes, string>;
const materialHints = {
  wood: "Рисунок древесины и тактильность могут добавлять теплоту и глубину. Оттенок, направление рисунка и отделку важно оценить по образцам и условиям эксплуатации.",
  stone: "Минеральные фактуры могут подчеркнуть объём и материальность. Камень и керамика отличаются свойствами; обсудите покрытие, уход и конкретное применение.",
  plaster: "Матовые минеральные поверхности могут создавать цельный фон, а рельеф — проявляться при боковом свете. Проверяйте фактуру и уход по выбранному материалу.",
  metal: "Металл может добавить точный, выразительный контраст дереву и минеральным фактурам. Полировка, шлифовка и покрытие по-разному отражают свет и требуют разного ухода.",
  glass: "Стекло может сохранять визуальную связь и пропускать свет, а матирование — уменьшать прозрачность. Уточните потребность в приватности и уходе.",
  textile: "Текстиль может смягчать визуальное восприятие и, в зависимости от ткани и конструкции, влиять на акустику. Учитывайте чистку, износ и привычки жильцов.",
  painted: "Окрашенные плоскости позволяют управлять цветом и объединять объёмы. Степень блеска влияет на отражения; уход зависит от конкретного покрытия.",
} satisfies Record<keyof typeof materials, string>;

function selectedHints<T extends string>(keys: readonly T[] | undefined, labels: Record<T,string>, hints: Record<T,string>): InteriorHint[] {
  return [...new Set(keys ?? [])].flatMap(key =>
    Object.hasOwn(labels, key) && Object.hasOwn(hints, key)
      ? [{ key, label: labels[key], explanation: hints[key] }]
      : []
  );
}

/** Guidance is derived from the answers. It is never persisted or exported as a requirement. */
export function getInteriorHints(data: InteriorAnswers, group: InteriorGroupKey, enabled = true): InteriorHint[] {
  if (!enabled) return [];
  switch (group) {
    case "atmosphere": return selectedHints(data.atmosphere, atmosphere, atmosphereHints);
    case "palettes": return selectedHints(data.palettes, palettes, paletteHints);
    case "materials": return selectedHints(data.materials, materials, materialHints);
  }
}

// Device-local UI preference; deliberately outside the brief store and export.
const guidanceStorageKey = "brief-interior-guidance";
export function readInteriorGuidancePreference(storage?: Pick<Storage, "getItem">): boolean {
  try {
    const value = (storage ?? (typeof window !== "undefined" ? window.localStorage : undefined))?.getItem(guidanceStorageKey);
    return value !== "off";
  } catch { return true; }
}
export function writeInteriorGuidancePreference(enabled: boolean, storage?: Pick<Storage, "setItem">): void {
  try {
    (storage ?? (typeof window !== "undefined" ? window.localStorage : undefined))?.setItem(guidanceStorageKey, enabled ? "on" : "off");
  } catch { /* The in-memory preference remains usable when storage is blocked. */ }
}
