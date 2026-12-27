import test from 'node:test';
import assert from 'node:assert/strict';
import { roomRecommendations } from '../lib/recommendations/room.ts';
const ids = input => roomRecommendations(input).map(t => t.id);
const has = (input,id) => ids(input).includes(`room.${id}`);
test('empty room without answers has no invented recommendation', () => assert.deepEqual(ids({name:'Кухня'}),[]));
test('coffee scenario leads, without selecting equipment', () => {
  const input={name:'Кухня-гостиная',details:{scenarios:['Кофе и чай','Приготовление еды']},equipment:[]};
  assert.equal(ids(input)[0],'room.coffee'); assert.equal(input.equipment.length,0);
});
test('existing coffee machine yields integration guidance not another purchase',()=>{
  const tips=roomRecommendations({name:'Кухня',equipment:[{name:'Кофемашина'}]});
  assert.equal(tips[0].id,'room.coffee'); assert.match(tips[0].explanation,/очистки/);
});
test('cooking habit only in kitchen or explicit scenario',()=>{
  const residents={habits:['cooking']};assert.ok(has({name:'Кухня-гостиная',residents},'cooking'));assert.ok(!has({name:'Спальня',residents},'cooking'));
});
test('pet hint only for entrance and affirmative answer',()=>{
  assert.ok(has({name:'Прихожая',residents:{petStatus:'yes'}},'pet'));
  assert.ok(!has({name:'Прихожая',residents:{petStatus:'no',hasPets:true}},'pet'));
  assert.ok(!has({name:'Кухня',residents:{petStatus:'yes'}},'pet'));
  assert.ok(has({name:'Прихожая',residents:{hasPets:true}},'pet'));
});
test('work advice respects a dedicated office',()=>{
  const residents={habits:['work']},roomNames=['Кабинет','Гостиная'];
  assert.ok(!has({name:'Гостиная',residents,roomNames},'work'));
  assert.ok(has({name:'Кабинет',residents,roomNames},'work'));
  assert.ok(has({name:'Гостиная',residents,roomNames,details:{scenarios:['Работа']}},'work'));
});
test('reading habit in living room, not bathroom',()=>{
 const residents={habits:['reading']};assert.ok(has({name:'Гостиная',residents},'reading'));assert.ok(!has({name:'Санузел',residents},'reading'));
});
test('storage choices are specific',()=>{
  const input={name:'Спальня',details:{storage:['Одежда','Постельное бельё']}};
  assert.deepEqual(ids(input),['room.clothes']);
});
test('laundry equipment and scenario produce one tip',()=>{
 const input={name:'Постирочная',details:{scenarios:['Стирка и сушка']},equipment:[{name:'Стиральная машина'}]};assert.equal(ids(input).filter(x=>x==='room.laundry').length,1);
});
test('combined room gets both functions',()=>{
 const input={name:'Кухня-гостиная',details:{scenarios:['Приготовление еды','Кино и ТВ']}};assert.ok(has(input,'cooking'));assert.ok(has(input,'media'));
});
test('old audio alias recognized',()=>assert.ok(has({name:'Гостиная',equipment:[{name:'Аккуст. сист.'}]},'music')));
test('saved scenario still works after rename',()=>assert.ok(has({name:'Комната 2',details:{scenarios:['Кофе и чай']}},'coffee')));
test('existing items text is not interpreted as definite equipment',()=>{
 assert.deepEqual(ids({name:'Кухня',details:{existing:'Возможно, кофемашина'}}),['room.existing']);
});
test('recommendations are deterministic and do not mutate source',()=>{
 const input={name:'Кухня-гостиная',details:{scenarios:['Кофе и чай','Приём гостей'],storage:['Посуда']},residents:{habits:['reading']},equipment:[{name:'Диван'}]};const before=structuredClone(input);const a=roomRecommendations(input);assert.deepEqual(a,roomRecommendations(input));assert.deepEqual(input,before);assert.equal(new Set(a.map(t=>t.id)).size,a.length);
});
