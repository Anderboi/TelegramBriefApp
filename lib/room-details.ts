export type RoomDetails = {
  area?: string;
  areaRange?: { min: string; max: string };
  scenarios?: string[];
  storage?: string[];
  notes?: string;
  existing?: string;
};

export function readRoomArea(value?: string): number | undefined {
  const text = value?.trim();
  if (!text || !/^\d+(?:[.,]\d{1,2})?$/.test(text)) return undefined;
  const number = Number(text.replace(',', '.'));
  return Number.isFinite(number) && number > 0 ? number : undefined;
}

export type RoomAreaRange = NonNullable<RoomDetails['areaRange']>;

export function roomAreaError(details?: RoomDetails): string | undefined {
  const range = details?.areaRange;
  if (range !== undefined) {
    if (!range.min.trim() && !range.max.trim()) return undefined;
    const min = readRoomArea(range.min), max = readRoomArea(range.max);
    if (min === undefined || max === undefined) return 'Укажите обе границы площади больше нуля.';
    if (min > max) return 'Нижняя граница не может быть больше верхней.';
    return undefined;
  }
  if (details?.area?.trim() && readRoomArea(details.area) === undefined) return 'Укажите площадь больше нуля, например 14,5.';
  return undefined;
}

export function roomAreaLabel(details?: RoomDetails, legacyArea?: number): string | undefined {
  const fmt = (n: number) => String(n).replace('.', ',');
  if (details?.areaRange !== undefined) {
    const min = readRoomArea(details.areaRange.min), max = readRoomArea(details.areaRange.max);
    if (min === undefined || max === undefined || min > max) return undefined;
    return min === max ? `${fmt(min)} м²` : `${fmt(min)}–${fmt(max)} м²`;
  }
  const area = details?.area !== undefined ? readRoomArea(details.area) : legacyArea;
  return area !== undefined && Number.isFinite(area) && area > 0 ? `${fmt(area)} м²` : undefined;
}

// Switching to a range from a known exact value keeps the value at both ends.
export function switchRoomAreaMode(details: RoomDetails, mode: 'range' | 'exact', legacyArea?: number): Partial<RoomDetails> {
  if (mode === 'range') {
    if (details.areaRange !== undefined) return {};
    const area = details.area ?? (legacyArea && Number.isFinite(legacyArea) && legacyArea > 0 ? String(legacyArea) : '');
    return { area: undefined, areaRange: {min: area, max: area} };
  }
  if (details.areaRange === undefined) return {};
  const { min, max } = details.areaRange;
  // Do not invent a midpoint or turn a range into an exact measurement.
  return { areaRange: undefined, area: readRoomArea(min) !== undefined && readRoomArea(min) === readRoomArea(max) ? min : '' };
}

// Visual starting handles are not saved answers. Only moved handles write a value.
export function roomAreaSlider(range: RoomAreaRange) {
  const min = readRoomArea(range.min), max = readRoomArea(range.max);
  const upper = Math.max(60, Math.ceil(Math.max(min ?? 0, max ?? 0) / 20) * 20);
  return { lower: 0.5, upper, from: min ?? 0.5, to: max ?? upper };
}

export function moveAreaHandle(range: RoomAreaRange, handle: 'min' | 'max', value: number): RoomAreaRange {
  if (!Number.isFinite(value) || value < 0.5) return range;
  const other = readRoomArea(handle === 'min' ? range.max : range.min);
  const next = other === undefined ? value : handle === 'min' ? Math.min(value, other) : Math.max(value, other);
  return { ...range, [handle]: String(next) };
}

// Compact range UI: show legacy exact values without rewriting them on mount.
export function compactRoomAreaSlider(details: RoomDetails, legacyArea?: number, extraUpper = 60) {
  const area = details.area !== undefined ? readRoomArea(details.area) : legacyArea;
  const validArea = area !== undefined && Number.isFinite(area) && area > 0 ? area : undefined;
  const range = details.areaRange ?? { min: validArea === undefined ? '' : String(validArea), max: validArea === undefined ? '' : String(validArea) };
  const { upper, from, to } = roomAreaSlider(range);
  const lower = Math.min(0.5, from, to);
  const limit = Math.max(upper, extraUpper);
  return { lower, upper: limit, values: [Math.min(from, to), Math.max(from, to === upper && !readRoomArea(range.max) ? limit : to)], step: lower < 0.5 ? 0.01 : 0.5 };
}

export function areaFromSlider(values: readonly number[]): Partial<RoomDetails> | undefined {
  if (values.length !== 2 || values.some(v => !Number.isFinite(v) || v <= 0)) return undefined;
  const fmt = (v: number) => String(Number(v.toFixed(2)));
  const min = fmt(Math.min(...values)), max = fmt(Math.max(...values));
  if (readRoomArea(min) === undefined || readRoomArea(max) === undefined) return undefined;
  return { area: undefined, areaRange: { min, max } };
}

export function clearRoomArea(): Partial<RoomDetails> {
  // An explicit empty range also suppresses fallback to an old premises area.
  return { area: undefined, areaRange: { min: '', max: '' } };
}

const profiles = {
  kitchen: { scenarios: ['Приготовление еды', 'Повседневные приёмы пищи', 'Кофе и чай', 'Совместная готовка', 'Приём гостей'], storage: ['Посуда', 'Продукты', 'Кухонная техника', 'Контейнеры и запасы', 'Сортировка отходов'] },
  living: { scenarios: ['Общение', 'Кино и ТВ', 'Чтение', 'Музыка', 'Приём гостей', 'Отдых'], storage: ['Книги', 'Аудио и медиатехника', 'Игры', 'Коллекции', 'Пледы и текстиль'] },
  bedroom: { scenarios: ['Сон и отдых', 'Чтение', 'Переодевание', 'Уход за собой'], storage: ['Одежда', 'Постельное бельё', 'Личные вещи', 'Книги'] },
  child: { scenarios: ['Сон и отдых', 'Учёба', 'Игры', 'Творчество', 'Общение'], storage: ['Одежда', 'Игрушки', 'Учебные материалы', 'Книги', 'Спортивный инвентарь'] },
  bathroom: { scenarios: ['Ежедневная гигиена', 'Душ', 'Ванна и отдых', 'Уход за собой', 'Стирка'], storage: ['Полотенца', 'Косметика', 'Бытовая химия', 'Грязное бельё', 'Запасы'] },
  entry: { scenarios: ['Сборы перед выходом', 'Переодевание', 'Возвращение домой'], storage: ['Верхняя одежда', 'Обувь', 'Сумки и ключи', 'Сезонные вещи', 'Вещи питомцев'] },
  office: { scenarios: ['Работа', 'Видеозвонки', 'Учёба', 'Чтение', 'Творчество'], storage: ['Документы', 'Книги', 'Рабочая техника', 'Канцелярия'] },
  dining: { scenarios: ['Повседневные приёмы пищи', 'Приём гостей', 'Семейное общение'], storage: ['Посуда', 'Столовый текстиль', 'Сервировочные предметы'] },
  wardrobe: { scenarios: ['Переодевание', 'Уход за одеждой'], storage: ['Одежда', 'Обувь', 'Сумки', 'Сезонные вещи', 'Чемоданы'] },
  utility: { scenarios: ['Уборка', 'Стирка и сушка', 'Хранение запасов', 'Уход за вещами'], storage: ['Бытовая химия', 'Инвентарь для уборки', 'Грязное бельё', 'Запасы', 'Сезонные вещи'] },
  outdoor: { scenarios: ['Отдых', 'Чтение', 'Растения', 'Работа'], storage: ['Сезонные вещи', 'Инвентарь для растений'] },
  general: { scenarios: ['Отдых', 'Работа', 'Хранение', 'Хобби', 'Бытовые задачи'], storage: ['Личные вещи', 'Сезонные вещи', 'Инвентарь', 'Запасы'] },
} as const;
type Profile = keyof typeof profiles;

// Matching changes the suggested choices only, never saved answers.
export function roomProfiles(name: string): Profile[] {
  const n = name.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim();
  const keys: Profile[] = [];
  if (/кухн/.test(n)) keys.push('kitchen');
  if (/гостин/.test(n) || n === 'зал') keys.push('living');
  if (/детск/.test(n)) keys.push('child');
  else if (/спальн/.test(n)) keys.push('bedroom');
  if (/ванн|сануз|с\s*\/\s*у|туалет|душев/.test(n)) keys.push('bathroom');
  if (/прихож|коридор|холл/.test(n)) keys.push('entry');
  if (/кабинет|мастерск/.test(n)) keys.push('office');
  if (/столов/.test(n)) keys.push('dining');
  if (/гардероб/.test(n)) keys.push('wardrobe');
  if (/кладов|постир|прачеч|хозблок/.test(n)) keys.push('utility');
  if (/балкон|лоджи|террас/.test(n)) keys.push('outdoor');
  return keys.length ? keys : ['general'];
}

export function roomDetailChoices(name: string, kind: 'scenarios' | 'storage', selected: readonly string[] = []): string[] {
  return [...new Set([...roomProfiles(name).flatMap(key => [...profiles[key][kind]]), ...selected])];
}

export function hasRoomDetails(details?: RoomDetails): boolean {
  return Boolean(details && (details.area?.trim() || details.areaRange?.min.trim() || details.areaRange?.max.trim() || details.notes?.trim() || details.existing?.trim() || details.scenarios?.length || details.storage?.length));
}

export function roomDetailSummary(details?: RoomDetails, legacyArea?: number): {label: string; value: string}[] {
  const rows: {label: string; value: string}[] = [];
  const add = (label: string, value?: string) => { if (value?.trim()) rows.push({label, value: value.trim()}); };
  add('Площадь (со слов клиента)', roomAreaLabel(details, legacyArea));
  add('Сценарии использования', details?.scenarios?.join('; '));
  add('Хранение', details?.storage?.join('; '));
  add('Существующие предметы', details?.existing);
  add('Индивидуальные пожелания', details?.notes);
  return rows;
}
