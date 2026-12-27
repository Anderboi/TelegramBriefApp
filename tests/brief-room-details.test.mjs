import test from 'node:test';
import assert from 'node:assert/strict';
import {roomProfiles, roomDetailChoices, readRoomArea, hasRoomDetails, roomDetailSummary} from '../lib/room-details.ts';

test('kitchen and bedroom have different choices',()=>{
  assert.ok(roomDetailChoices('Кухня','scenarios').includes('Приготовление еды'));
  assert.ok(roomDetailChoices('Спальня','scenarios').includes('Сон и отдых'));
  assert.ok(!roomDetailChoices('Спальня','scenarios').includes('Приготовление еды'));
});
test('mixed use keeps both sets',()=>assert.deepEqual(roomProfiles('Кухня-гостиная'),['kitchen','living']));
test('unknown name uses generic choices',()=>assert.deepEqual(roomProfiles('Моя комната'),['general']));
test('renaming preserves selected options',()=>assert.ok(roomDetailChoices('Спальня','storage',['Посуда']).includes('Посуда')));
test('choices deduplicate',()=>{ const choices=roomDetailChoices('Кухня-гостиная','scenarios',['Приём гостей']);assert.equal(new Set(choices).size,choices.length);});
test('area supports comma and dot',()=>{assert.equal(readRoomArea('14,5'),14.5);assert.equal(readRoomArea(' 14.5 '),14.5);});
test('invalid or empty area is not interpreted as zero',()=>{for(const v of ['', '0','-3','1e4','12,345','NaN','14.']) assert.equal(readRoomArea(v),undefined);});
test('unfinished input is retained as meaningful raw detail',()=>{assert.equal(hasRoomDetails({area:'14.'}),true);assert.equal(hasRoomDetails({notes:'  ',storage:[]}),false);});
test('summary excludes empty fields, keeps chosen wishes, formats area',()=>assert.deepEqual(roomDetailSummary({area:'15,2',storage:['Книги'],notes:'  Тихо  '}),[{label:'Площадь (со слов клиента)',value:'15,2 м²'},{label:'Хранение',value:'Книги'},{label:'Индивидуальные пожелания',value:'Тихо'}]));
test('legacy area fallback is used only when new area is absent',()=>{assert.equal(roomDetailSummary(undefined,12)[0].value,'12 м²');assert.equal(roomDetailSummary({area:'14'},12)[0].value,'14 м²');});
