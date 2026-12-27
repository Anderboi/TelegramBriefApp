import { roomProfiles, type RoomDetails } from './room-details.ts';

type Category = 'Мебель' | 'Техника' | 'Сантехника' | 'Освещение' | 'Декор' | 'Другое';
export type RoomEquipmentSuggestion = Readonly<{ name: string; category: Category }>;
const furniture = (name: string): RoomEquipmentSuggestion => ({ name, category: 'Мебель' });
const appliance = (name: string): RoomEquipmentSuggestion => ({ name, category: 'Техника' });
const sanitary = (name: string): RoomEquipmentSuggestion => ({ name, category: 'Сантехника' });
const light = (name: string): RoomEquipmentSuggestion => ({ name, category: 'Освещение' });
const other = (name: string): RoomEquipmentSuggestion => ({ name, category: 'Другое' });
const decor = (name: string): RoomEquipmentSuggestion => ({ name, category: 'Декор' });

// The catalog describes objects, not mandatory purchases or technical solutions.
// Stable names and existing categories preserve the current equipment editor/PDF.
const catalog = {
  fridge: appliance('Холодильник'), hob: appliance('Варочная поверхность'), sink: sanitary('Кухонная мойка'), oven: appliance('Духовой шкаф'), dishwasher: appliance('Посудомоечная машина'), hood: appliance('Вытяжка'), microwave: appliance('Микроволновая печь'), kitchen: furniture('Кухонный гарнитур'), island: furniture('Кухонный остров'), coffee: appliance('Кофемашина'), grinder: appliance('Кофемолка'), kettle: appliance('Чайник'), toaster: appliance('Тостер'), filter: sanitary('Фильтр питьевой воды'), bin: other('Контейнеры для отходов'), pantry: furniture('Шкаф для продуктов'),
  table: furniture('Обеденный стол'), chair: furniture('Стул'), bar: furniture('Барный стул'), sideboard: furniture('Буфет'), pendant: light('Подвесной светильник'),
  sofa: furniture('Диван'), armchair: furniture('Кресло'), coffeeTable: furniture('Журнальный столик'), sideTable: furniture('Приставной столик'), media: furniture('ТВ-тумба'), tv: appliance('Телевизор'), projector: appliance('Проектор'), audio: appliance('Акустическая система'), bookcase: furniture('Книжный стеллаж'), shelf: furniture('Полка'), display: furniture('Витрина'), floorlamp: light('Торшер'), rug: decor('Ковёр'), curtains: decor('Шторы'),
  bed: furniture('Кровать'), nightstand: furniture('Прикроватная тумба'), wardrobe: furniture('Шкаф для одежды'), dresser: furniture('Комод'), mirror: decor('Зеркало'), dressing: furniture('Туалетный столик'), sconce: light('Бра'), desk: furniture('Письменный стол'), officeChair: furniture('Рабочее кресло'), deskLamp: light('Настольная лампа'), toyStorage: furniture('Система хранения игрушек'), playTable: furniture('Игровой стол'), monitor: appliance('Монитор'),
  basin: sanitary('Раковина'), vanity: furniture('Тумба под раковину'), toilet: sanitary('Унитаз'), bath: sanitary('Ванна'), shower: sanitary('Душевая зона'), towelRail: sanitary('Полотенцесушитель'), bathroomCabinet: furniture('Шкаф для ванной'), hygiene: sanitary('Гигиенический душ'), washer: appliance('Стиральная машина'), dryer: appliance('Сушильная машина'), laundryBasket: other('Корзина для белья'), ironing: other('Гладильная доска'), dryingRack: other('Сушилка для белья'), vacuum: appliance('Пылесос'), cleaning: furniture('Хозяйственный шкаф'), rack: furniture('Стеллаж'), storage: furniture('Шкаф'), linen: furniture('Шкаф для белья'),
  shoe: furniture('Обувница'), bench: furniture('Банкетка'), hooks: furniture('Вешалка'), keyTray: other('Органайзер для ключей'), petStorage: furniture('Секция хранения вещей питомца'),
  outdoorChair: furniture('Кресло для балкона / террасы'), outdoorTable: furniture('Стол для балкона / террасы'), planter: decor('Кашпо'), ceilingLight: light('Потолочный светильник'),
} as const;
type ItemId = keyof typeof catalog;
type Profile = ReturnType<typeof roomProfiles>[number];

const byProfile: Record<Profile, readonly ItemId[]> = {
  kitchen: ['fridge','hob','sink','oven','dishwasher','hood','kitchen','microwave','filter','table','chair','island','bar','bin','pantry','toaster','pendant'],
  living: ['sofa','armchair','coffeeTable','media','tv','floorlamp','bookcase','sideTable','rug','curtains','ceilingLight'],
  bedroom: ['bed','nightstand','wardrobe','dresser','sconce','curtains','mirror','dressing','floorlamp'],
  child: ['bed','wardrobe','desk','officeChair','toyStorage','bookcase','deskLamp','playTable','curtains','ceilingLight'],
  bathroom: ['basin','vanity','toilet','shower','bath','mirror','towelRail','bathroomCabinet','hygiene','washer','laundryBasket','sconce'],
  entry: ['wardrobe','shoe','bench','mirror','hooks','keyTray','ceilingLight'],
  office: ['desk','officeChair','deskLamp','bookcase','rack','monitor','dresser','ceilingLight'],
  dining: ['table','chair','sideboard','pendant','display'],
  wardrobe: ['wardrobe','mirror','dresser','rack','bench','ironing','ceilingLight'],
  utility: ['rack','cleaning','washer','dryer','laundryBasket','dryingRack','ironing','vacuum','ceilingLight'],
  outdoor: ['outdoorChair','outdoorTable','planter','rack'],
  general: ['storage','rack','shelf','ceilingLight'],
};

// Explicit answers rank relevant options first. Never infer quantities from habits.
const byScenario: Readonly<Record<string, readonly ItemId[]>> = {
  'Приготовление еды': ['hob','oven','sink','hood','fridge'],
  'Кофе и чай': ['coffee','grinder','kettle'],
  'Совместная готовка': ['island','dishwasher'],
  'Повседневные приёмы пищи': ['table','chair'],
  'Приём гостей': ['table','chair','sideboard'],
  'Семейное общение': ['table','chair'],
  'Кино и ТВ': ['tv','projector','audio','media'],
  'Музыка': ['audio'],
  'Чтение': ['bookcase','floorlamp'],
  'Работа': ['desk','officeChair','deskLamp'],
  'Видеозвонки': ['desk','officeChair','deskLamp','monitor'],
  'Учёба': ['desk','officeChair','deskLamp'],
  'Творчество': ['desk','deskLamp','rack'],
  'Игры': ['playTable','toyStorage'],
  'Сон и отдых': ['bed','nightstand'],
  'Переодевание': ['wardrobe','mirror'],
  'Уход за собой': ['mirror'],
  'Душ': ['shower','towelRail'],
  'Ванна и отдых': ['bath','towelRail'],
  'Стирка': ['washer','laundryBasket'],
  'Стирка и сушка': ['washer','dryer','laundryBasket','dryingRack'],
  'Уборка': ['vacuum','cleaning'],
  'Уход за вещами': ['ironing','dryingRack'],
  'Растения': ['planter'],
};
const byStorage: Readonly<Record<string, readonly ItemId[]>> = {
  'Посуда': ['sideboard'], 'Продукты': ['pantry'], 'Контейнеры и запасы': ['pantry'], 'Сортировка отходов': ['bin'],
  'Книги': ['bookcase'], 'Аудио и медиатехника': ['media'], 'Коллекции': ['display'], 'Пледы и текстиль': ['dresser'],
  'Одежда': ['wardrobe','dresser'], 'Постельное бельё': ['linen'], 'Игрушки': ['toyStorage'], 'Учебные материалы': ['bookcase','desk'],
  'Косметика': ['bathroomCabinet'], 'Полотенца': ['bathroomCabinet'], 'Бытовая химия': ['cleaning'], 'Грязное бельё': ['laundryBasket'],
  'Верхняя одежда': ['wardrobe','hooks'], 'Обувь': ['shoe'], 'Сумки и ключи': ['keyTray'], 'Вещи питомцев': ['petStorage'],
  'Документы': ['rack'], 'Рабочая техника': ['desk'], 'Канцелярия': ['desk','dresser'], 'Столовый текстиль': ['sideboard'], 'Сервировочные предметы': ['sideboard'],
  'Инвентарь для уборки': ['cleaning'], 'Чемоданы': ['rack'], 'Сезонные вещи': ['storage'], 'Запасы': ['rack'], 'Личные вещи': ['storage'], 'Инвентарь': ['rack'],
};

function normalizeName(name: string): string {
  return name.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').replace(/[.]/g, '').trim().replace(/\s+/g, ' ');
}
const aliases: Readonly<Record<string, string>> = {
  'свч': 'микроволновая печь', 'микроволновка': 'микроволновая печь',
  'духовка': 'духовой шкаф', 'аккуст сист': 'акустическая система', 'акуст сист': 'акустическая система',
  'журнальный стол': 'журнальный столик', 'телевизор (тв)': 'телевизор',
};
function nameKey(name: string): string {
  const key = normalizeName(name);
  return Object.prototype.hasOwnProperty.call(aliases, key) ? aliases[key] : key;
}

export function hasEquipmentSuggestion(items: readonly { name: string }[], name: string): boolean {
  const key = nameKey(name);
  return items.some(item => nameKey(item.name) === key);
}

export const ROOM_EQUIPMENT_VISIBLE_LIMIT = 8;

export function suggestRoomEquipment(
  roomName: string,
  details?: Pick<RoomDetails, 'scenarios' | 'storage'>,
  existing: readonly { name: string }[] = [],
): RoomEquipmentSuggestion[] {
  const profiles = roomProfiles(roomName);
  const normalized = normalizeName(roomName);
  const narrowToilet = /туалет|гостев.*сануз/.test(normalized) && !/ванн|душев/.test(normalized);
  const pantryOnly = /кладов/.test(normalized) && !/постир|прачеч/.test(normalized);
  // Interleave profile defaults so mixed spaces show both functions immediately.
  const lists = profiles.map(profile => byProfile[profile]);
  const longest = Math.max(0, ...lists.map(list => list.length));
  const mixed = Array.from({ length: longest }, (_, index) => lists.flatMap(list => index < list.length ? [list[index]] : [])).flat();
  const base = mixed.filter(id =>
    !(narrowToilet && ['bath','shower','washer','laundryBasket'].includes(id)) &&
    !(pantryOnly && ['washer','dryer','laundryBasket','dryingRack','ironing'].includes(id))
  );
  const contextual = [
    ...(details?.scenarios ?? []).flatMap(answer => Object.prototype.hasOwnProperty.call(byScenario, answer) ? byScenario[answer] : []),
    ...(details?.storage ?? []).flatMap(answer => Object.prototype.hasOwnProperty.call(byStorage, answer) ? byStorage[answer] : []),
  ];
  // Explicit selections can intentionally extend a room's default function.
  // No automatic writes, no removal of saved items, stable order and deduplication.
  return [...new Set([...contextual, ...base])]
    .map(id => catalog[id])
    .filter(item => !hasEquipmentSuggestion(existing, item.name));
}
