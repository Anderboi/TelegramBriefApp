import { test } from 'node:test';
import assert from 'node:assert/strict';
import { suggestRoomEquipment, hasEquipmentSuggestion, ROOM_EQUIPMENT_VISIBLE_LIMIT } from '../lib/room-equipment-suggestions.ts';
const names = (room, details, existing) => suggestRoomEquipment(room, details, existing).map(item => item.name);

test('kitchen has relevant appliances but no bedroom/bathroom furniture', () => {
  const result = names('Кухня');
  for (const name of ['Холодильник','Варочная поверхность','Посудомоечная машина','Кухонная мойка']) assert.ok(result.includes(name));
  for (const name of ['Кровать','Унитаз','Ванна']) assert.ok(!result.includes(name));
});
test('combined room joins both profiles without duplicates', () => {
  const result = names('Кухня-гостиная');
  assert.ok(result.slice(0,8).includes('Холодильник') && result.slice(0,8).includes('Диван'));
  assert.equal(new Set(result).size, result.length);
});
test('coffee options rank first only when explicitly selected', () => {
  assert.ok(!names('Кухня').includes('Кофемашина'));
  assert.deepEqual(names('Кухня', {scenarios:['Кофе и чай']}).slice(0,3), ['Кофемашина','Кофемолка','Чайник']);
});
test('cinema adds projector and sound without changing base items', () => {
  const result = names('Гостиная', {scenarios:['Кино и ТВ']});
  assert.deepEqual(result.slice(0,4), ['Телевизор','Проектор','Акустическая система','ТВ-тумба']);
  assert.ok(result.includes('Диван'));
});
test('study in child room promotes desk and lamp', () => {
  const result = names('Детская', {scenarios:['Учёба']});
  assert.deepEqual(result.slice(0,3), ['Письменный стол','Рабочее кресло','Настольная лампа']);
});
test('storage answers influence ranking and preserve deduplication', () => {
  const result = names('Прихожая', {storage:['Обувь','Верхняя одежда','Обувь']});
  assert.equal(result[0], 'Обувница');
  assert.equal(result.filter(name=>name==='Обувница').length, 1);
});
test('laundry and pantry get different default suggestions', () => {
  assert.ok(names('Постирочная').includes('Стиральная машина'));
  assert.ok(!names('Кладовая').includes('Стиральная машина'));
  assert.ok(names('Кладовая', {scenarios:['Стирка и сушка']}).includes('Стиральная машина'));
});
test('guest WC avoids irrelevant default bath equipment', () => {
  const result = names('Гостевой санузел');
  assert.ok(result.includes('Унитаз'));
  assert.ok(!result.includes('Ванна') && !result.includes('Стиральная машина'));
});
test('already added names and unambiguous legacy aliases are excluded', () => {
  const result = names('Кухня', {scenarios:['Кофе и чай']}, [{name:'  кофемашина '},{name:'СВЧ'},{name:'ДУХОВКА'}]);
  for (const name of ['Кофемашина','Микроволновая печь','Духовой шкаф']) assert.ok(!result.includes(name));
  assert.ok(hasEquipmentSuggestion([{name:'Аккуст. сист.'}], 'Акустическая система'));
});
test('unknown room stays neutral; custom explicit scenarios remain supported', () => {
  assert.ok(!names('Моя комната').includes('Кровать'));
  assert.ok(names('Моя комната', {scenarios:['Работа']}).includes('Письменный стол'));
});
test('unknown or inherited obsolete choices never crash or invent matches', () => {
  const base = names('Спальня');
  assert.deepEqual(names('Спальня', {scenarios:['Неизвестный','constructor','__proto__'], storage:['toString']}), base);
});
test('all twelve profiles use valid categories and stable distinct names', () => {
  for (const room of ['Кухня','Гостиная','Спальня','Детская','Ванная','Прихожая','Кабинет','Столовая','Гардеробная','Постирочная','Балкон','Другое']) {
    const items = suggestRoomEquipment(room);
    assert.ok(items.length > 0);
    assert.equal(new Set(items.map(item=>item.name)).size, items.length);
    assert.ok(items.every(item=>['Мебель','Техника','Сантехника','Освещение','Декор','Другое'].includes(item.category)));
  }
  assert.equal(ROOM_EQUIPMENT_VISIBLE_LIMIT,8);
});
test('never mutates room answers or equipment list; deterministic ordering', () => {
  const details = Object.freeze({scenarios:Object.freeze(['Кофе и чай']),storage:Object.freeze(['Посуда'])});
  const existing = Object.freeze([Object.freeze({name:'Кофемашина',quantity:2})]);
  const first = suggestRoomEquipment('Кухня',details,existing);
  assert.deepEqual(first,suggestRoomEquipment('Кухня',details,existing));
  assert.equal(existing[0].quantity,2);
  assert.equal(details.scenarios[0],'Кофе и чай');
});
