import type { EngineeringContext, EngineeringNeeds } from './engineering-options.ts';

export type EngineeringRecommendation = {
  id: string;
  title: string;
  explanation: string;
  rooms: { roomId: string; name: string }[];
};

// Only active rooms and explicitly supplied answers inform these discussion prompts.
// The rules never modify the brief or prescribe technical specifications.
export function engineeringRecommendations(context: EngineeringContext, needs?: EngineeringNeeds): EngineeringRecommendation[] {
  const rooms = context.rooms ?? [];
  const groups = context.equipmentRooms ?? [];
  const selected = new Set(needs?.selected ?? []);
  const habits = new Set(context.habits ?? []);
  const norm = (s: string) => s.toLocaleLowerCase('ru-RU').replace(/ё/g, 'е').trim();
  const active = rooms.map(room => {
    const matching = groups.filter(group => group.room_id === room.roomId);
    return {
      room,
      name: norm(room.name),
      scenarios: new Set(matching.flatMap(group => group.details?.scenarios ?? [])),
      items: matching.flatMap(group => (group.equipment ?? []).map(item => norm(item.name))),
    };
  });
  type Active = typeof active[number];
  const scenario = (room: Active, ...values: string[]) => values.some(value => room.scenarios.has(value));
  const item = (room: Active, pattern: RegExp) => room.items.some(name => pattern.test(name));
  const result: EngineeringRecommendation[] = [];
  const add = (id: string, title: string, explanation: string, matches: Active[], global = false) => {
    if (matches.length || global) result.push({ id, title, explanation, rooms: matches.map(r => r.room) });
  };
  const coffee = active.filter(r => scenario(r,'Кофе и чай') || item(r,/кофемашин|кофемолк|кофевар|чайник/));
  add('coffee','Подключения в кофейной зоне','Уточните, какие приборы будут работать одновременно и нужна ли выбранной кофемашине подводка воды. Расположение подключений согласуйте с мебелью.',coffee);
  const work = active.filter(r => scenario(r,'Работа','Учёба','Видеозвонки') || item(r,/письменн.*стол|рабоч.*стол|рабочее кресло|монитор/) || /кабинет/.test(r.name));
  add('work','Подключения рабочего места','Перечислите устройства, которыми пользуетесь одновременно: компьютер, монитор, зарядки, настольный свет. Уточните необходимость проводного интернета и расположение кабелей.',work, !work.length && (habits.has('work') || habits.has('study')));
  const cinema = active.filter(r => scenario(r,'Кино и ТВ') || item(r,/телевизор|проектор|тв-тумб|домашн.*кинотеатр/));
  add('cinema','Экран и мультимедиа','Уточните место экрана, подключение источников сигнала, скрытие кабелей и возможность приглушить свет при просмотре.',cinema, !cinema.length && selected.has('tvMedia'));
  const music = active.filter(r => scenario(r,'Музыка') || item(r,/акустическ|акуст\.?\s*сист|аккуст\.?\s*сист|аудиосистем|усилител|проигрывател/));
  add('music','Подключение аудиосистемы','Уточните, где будет аппаратура, какие источники звука используются и как будут проходить кабели. Если важна тишина в соседних комнатах, обсудите акустический комфорт.',music,!music.length && (habits.has('music') || selected.has('audio')));
  const laundry = active.filter(r => scenario(r,'Стирка','Стирка и сушка') || item(r,/стиральн.*машин|сушильн.*машин/) || /постир|прачеч/.test(r.name));
  add('laundry','Подключение стиральной и сушильной техники','Уточните типы техники, место подключений и доступ для обслуживания; обсудите защиту от протечек в местах подачи воды.',laundry);
  const robot = active.filter(r => item(r,/робот[\s-]*пылесос|робот[\s-]*уборщик/));
  add('robot','Зарядная станция робота-пылесоса','Предусмотрите доступное место для базы, питание и свободный подъезд. Если модель требует подключения к воде и сливу, уточните это заранее.',robot);
  const kitchen = active.filter(r => item(r,/варочн.*поверхност|духов.*шкаф|посудомоеч|холодильник|вытяжк|микроволнов|духовка/));
  add('kitchen','Подключение встроенной кухонной техники','Сопоставьте перечень техники с будущими местами установки. Уточните требования производителей к питанию, воде, вентиляции и доступу для обслуживания.',kitchen);
  const bedroom = active.filter(r => /спальн|детск/.test(r.name) || scenario(r,'Сон и отдых') || item(r,/кровать/));
  add('bedroom','Свет возле кровати','Уточните, удобно ли выключать основной свет и пользоваться локальным светом, не вставая с кровати. При необходимости обсудите ночную подсветку маршрута до санузла.',bedroom);
  const reading = active.filter(r => scenario(r,'Чтение'));
  add('reading','Свет для чтения','Уточните, где обычно читаете и нужен ли независимо включаемый свет, чтобы не мешать тем, кто отдыхает рядом.',reading,!reading.length && habits.has('reading'));
  const wet = active.filter(r => /кухн|ванн|сануз|туалет|душев|постир|прачеч|с\s*\/\s*у/.test(r.name) || item(r,/мойка|раковина|ванна|унитаз|душевая|посудомоеч|стиральн.*машин/));
  add('water','Защита от протечек и доступ к подключениям','Уточните зоны с подводом воды, доступ к запорной арматуре и возможность обслуживания. Если нужна защита от протечек, обсудите её охват со специалистом.',wet, !wet.length && selected.has('leakProtection'));
  add('temperature','Разные настройки температуры','Уточните, где хочется теплее или прохладнее и в какое время суток. Возможность независимого управления зависит от существующих и проектируемых систем.',[],selected.has('roomTemperature'));
  add('network','Покрытие интернета','Уточните помещения, где особенно важна стабильная связь, и удобное место для сетевого оборудования. Способ подключения проверяют с учётом планировки и материалов стен.',[],selected.has('wifi') || selected.has('wiredInternet') || selected.has('networkStorage'));
  add('shade','Управление шторами','Уточните, какие окна должны иметь автоматическое управление и где требуется обычное ручное управление. Подключения и место установки согласуйте с оформлением окон.',[],selected.has('shadeControl'));
  add('away','Что происходит при уходе из дома','Опишите, что должно отключаться или переключаться при выходе, а что должно оставаться включённым. Согласуйте безопасную работу оборудования со специалистом.',[],selected.has('away'));
  add('manual','Ручное управление при автоматизации','Уточните, какими функциями должно быть удобно пользоваться обычными выключателями и органами управления, в том числе без приложения.',[],selected.has('manual') && (['lightControl','shadeControl','climateControl','away','remote'] as const).some(key => selected.has(key)));
  return result;
}
