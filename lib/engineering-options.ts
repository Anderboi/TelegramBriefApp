// Needs are expressed by the client. They are not engineering specifications.
export const engineeringGroups = [
  { id: 'climate', label: 'Микроклимат', items: [
    { id: 'freshAir', label: 'Свежий воздух' }, { id: 'warmth', label: 'Комфортная температура зимой' },
    { id: 'cooling', label: 'Прохлада летом' }, { id: 'warmFloor', label: 'Тёплый пол' },
    { id: 'quietClimate', label: 'Тихая работа оборудования' }, { id: 'roomTemperature', label: 'Разная температура в помещениях' },
  ] },
  { id: 'lighting', label: 'Освещение', items: [
    { id: 'taskLight', label: 'Яркий свет для работы' }, { id: 'localLight', label: 'Локальный свет для чтения и занятий' },
    { id: 'eveningLight', label: 'Мягкий вечерний свет' }, { id: 'dimming', label: 'Регулировка яркости' },
    { id: 'nightLight', label: 'Ночной свет для передвижения' },
  ] },
  { id: 'water', label: 'Водоснабжение', items: [
    { id: 'drinkingWater', label: 'Питьевая вода из крана' }, { id: 'waterTemperature', label: 'Стабильная температура воды' },
    { id: 'hotWater', label: 'Горячая вода при отключениях' }, { id: 'leakProtection', label: 'Защита от протечек' },
    { id: 'serviceAccess', label: 'Удобный доступ для обслуживания' },
  ] },
  { id: 'power', label: 'Электрика', items: [
    { id: 'charging', label: 'Удобная зарядка устройств' }, { id: 'kitchenPower', label: 'Подключение кухонной техники' },
    { id: 'workPower', label: 'Питание рабочего места' }, { id: 'cleaningPower', label: 'Места подключения уборочной техники' },
    { id: 'spareOutlets', label: 'Резерв розеток для будущих потребностей' },
  ] },
  { id: 'media', label: 'Связь и мультимедиа', items: [
    { id: 'wifi', label: 'Wi-Fi во всех помещениях' }, { id: 'wiredInternet', label: 'Проводной интернет' },
    { id: 'tvMedia', label: 'ТВ и домашний кинотеатр' }, { id: 'audio', label: 'Аудиосистема' },
    { id: 'networkStorage', label: 'Место для сетевого оборудования' },
  ] },
  { id: 'automation', label: 'Автоматизация', items: [
    { id: 'lightControl', label: 'Управление освещением' }, { id: 'shadeControl', label: 'Управление шторами и жалюзи' },
    { id: 'climateControl', label: 'Управление климатом' }, { id: 'away', label: 'Сценарий ухода из дома' },
    { id: 'remote', label: 'Управление из приложения' }, { id: 'manual', label: 'Обычное ручное управление' },
  ] },
] as const;
export type EngineeringGroupId = typeof engineeringGroups[number]['id'];
export type EngineeringNeedKey = typeof engineeringGroups[number]['items'][number]['id'];
export const engineeringNeedKeys = engineeringGroups.flatMap(group => group.items.map(item => item.id)) as [EngineeringNeedKey, ...EngineeringNeedKey[]];
export type EngineeringNeeds = { selected?: EngineeringNeedKey[]; notes?: string };
export const engineeringSystemKeys = ['heatingSystem','warmFloorRooms','conditioningSystem','purificationSystem','electricSystem'] as const;
export type EngineeringCategory = typeof engineeringSystemKeys[number];

export function toggleEngineeringNeed(needs: EngineeringNeeds | undefined, id: EngineeringNeedKey): EngineeringNeeds {
  const selected = needs?.selected ?? [];
  return { ...needs, selected: selected.includes(id) ? selected.filter(value => value !== id) : [...selected, id] };
}
export function engineeringNeedsSummary(needs?: EngineeringNeeds): { label: string; value: string }[] {
  const selected = new Set(needs?.selected ?? []);
  const rows: {label: string; value: string}[] = engineeringGroups.flatMap(group => {
    const values = group.items.filter(item => selected.has(item.id)).map(item => item.label);
    return values.length ? [{label: group.label, value: values.join('; ')}] : [];
  });
  if (needs?.notes?.trim()) rows.push({label: 'Дополнительные пожелания', value: needs.notes.trim()});
  return rows;
}

// Structural inputs keep this rule engine independent of React, Zod and persistence.
export type EngineeringContext = {
  objectType?: string;
  condition?: string;
  habits?: readonly string[];
  rooms?: readonly { roomId: string; name: string }[];
  equipmentRooms?: readonly {
    room_id: string; details?: { scenarios?: readonly string[] }; equipment?: readonly { name: string }[];
  }[];
};
export function engineeringHints(context: EngineeringContext): Partial<Record<EngineeringGroupId, string>> {
  const rooms = context.rooms ?? [];
  const activeIds = new Set(rooms.map(room => room.roomId));
  const active = (context.equipmentRooms ?? []).filter(room => activeIds.has(room.room_id));
  const scenarios = new Set(active.flatMap(room => room.details?.scenarios ?? []));
  const items = active.flatMap(room => (room.equipment ?? []).map(item => item.name.toLocaleLowerCase('ru-RU')));
  const names = rooms.map(room => room.name.toLocaleLowerCase('ru-RU'));
  const hasRoom = (pattern: RegExp) => names.some(name => pattern.test(name));
  const hasItem = (pattern: RegExp) => items.some(name => pattern.test(name));
  const habits = new Set(context.habits ?? []);
  const work = habits.has('work') || habits.has('study') || scenarios.has('Работа') || scenarios.has('Учёба') || scenarios.has('Видеозвонки');
  const media = scenarios.has('Кино и ТВ') || scenarios.has('Музыка') || habits.has('music') || hasItem(/телевизор|проектор|акустическ/);
  const result: Partial<Record<EngineeringGroupId, string>> = {};
  if (context.objectType === 'house' || context.objectType === 'townhouse') result.climate = 'Для дома уточните, какие системы уже предусмотрены и как хотите регулировать климат в разных помещениях.';
  else if (context.condition === 'finished' || context.condition === 'livedIn') result.climate = 'Уточните, устраивает ли существующее отопление и вентиляция и что хотелось бы улучшить.';
  else if (hasRoom(/спальн|детск/)) result.climate = 'Подумайте о температуре, свежем воздухе и допустимом шуме оборудования во время сна.';
  if (work) result.lighting = 'Вы указали работу или учёбу дома. Продумайте свет на рабочем месте и отдельные сценарии для отдыха.';
  else if (habits.has('reading') || scenarios.has('Чтение')) result.lighting = 'Для чтения уточните место локального света и возможность пользоваться им независимо от общего освещения.';
  if (hasRoom(/кухн|ванн|сануз|туалет|постир|душев|с\s*\/\s*у/)) result.water = 'Уточните, где нужна питьевая вода, какие точки водоснабжения планируются и как обеспечить доступ для обслуживания.';
  if (scenarios.has('Кофе и чай') || hasItem(/кофемашин|кофемолк|чайник/)) result.power = 'Учтите подключение кофейной зоны и другой техники, которой будете пользоваться одновременно.';
  else if (work) result.power = 'Для рабочего места перечислите устройства, которые нужно подключать или заряжать одновременно.';
  else if (habits.has('cooking') || hasRoom(/кухн/)) result.power = 'Сопоставьте пожелания по розеткам с перечнем кухонной техники и местами её использования.';
  if (work || media) result.media = work ? 'Для работы и видеозвонков уточните, где особенно важна стабильная связь и нужны ли проводные подключения.' : 'Для кино или музыки уточните расположение техники, управление и предполагаемые места подключения.';
  if (rooms.length > 1) result.automation = 'Если хотите управлять несколькими помещениями, опишите удобные сценарии и возможность обычного ручного управления.';
  return result;
}
