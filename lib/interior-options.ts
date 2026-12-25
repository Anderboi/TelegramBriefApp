// Choices describe the client's preferences, not a prescribed 21·11 interior.
export const direction = { decided: "Есть представление", explore: "Хочу разобраться", designer: "Доверить дизайнеру" } as const;
export const atmosphere = { calm: "Спокойный", cozy: "Уютный", airy: "Воздушный", expressive: "Выразительный", strict: "Лаконичный", livedIn: "Живой и индивидуальный" } as const;
export const palettes = { light: "Светлые тона", warm: "Тёплые оттенки", cool: "Холодные оттенки", dark: "Тёмные тона", muted: "Приглушённые цвета", contrast: "Контрастные сочетания", accents: "Яркие акценты" } as const;
export const materials = { wood: "Дерево и шпон", stone: "Камень и керамика", plaster: "Штукатурка и бетон", metal: "Металл", glass: "Стекло", textile: "Текстиль", painted: "Окрашенные поверхности" } as const;
// Legacy v4 compatibility only. Never shown as a selectable group.
export const styles = { modern: "Современный", minimal: "Минимализм", classic: "Классика", nordic: "Скандинавский", industrial: "Индустриальный", japanese: "Японские мотивы", eclectic: "Эклектика" } as const;
export type InteriorAnswers = {
  direction?: keyof typeof direction;
  atmosphere?: (keyof typeof atmosphere)[];
  palettes?: (keyof typeof palettes)[];
  materials?: (keyof typeof materials)[];
  styles?: (keyof typeof styles)[];
  likes?: string;
  dislikes?: string;
  references?: string;
};
export function interiorSummary(data: InteriorAnswers) {
  const rows: {label:string;value:string}[] = [];
  const add = (label:string, value?:string) => { if (value?.trim()) rows.push({label, value: value.trim()}); };
  const list = <T extends string>(keys: readonly T[] | undefined, labels: Record<T,string>) => keys?.map(key=>labels[key]).join("; ");
  add("Ранее указанный подход к выбору", data.direction ? direction[data.direction] : undefined);
  add("Атмосфера", list(data.atmosphere, atmosphere));
  add("Цветовые предпочтения", list(data.palettes, palettes));
  add("Материалы и фактуры", list(data.materials, materials));
  add("Ранее указанные стилистические ориентиры", list(data.styles, styles));
  add("Что нравится", data.likes);
  add("Чего избегать", data.dislikes);
  add("Референсы", data.references);
  return rows;
}
export function normalizeInterior(data: InteriorAnswers): InteriorAnswers {
  return {
    direction: data.direction,
    atmosphere: data.atmosphere === undefined ? undefined : [...new Set(data.atmosphere)],
    palettes: data.palettes === undefined ? undefined : [...new Set(data.palettes)],
    materials: data.materials === undefined ? undefined : [...new Set(data.materials)],
    styles: data.styles === undefined ? undefined : [...new Set(data.styles)],
    likes: data.likes?.trim() || undefined,
    dislikes: data.dislikes?.trim() || undefined,
    references: data.references?.trim() || undefined,
  };
}
