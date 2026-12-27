import test from 'node:test';
import assert from 'node:assert/strict';
import { engineeringGroups, engineeringNeedKeys, engineeringNeedsSummary, toggleEngineeringNeed, engineeringHints, engineeringSystemKeys } from '../lib/engineering-options.ts';

test('six distinct groups and unique options',()=>{
  assert.equal(engineeringGroups.length,6);assert.equal(new Set(engineeringNeedKeys).size,engineeringNeedKeys.length);
  assert.equal(engineeringSystemKeys.length,5);
});
test('empty answers are not invented',()=>{assert.deepEqual(engineeringNeedsSummary(undefined),[]);assert.deepEqual(engineeringHints({}),{});});
test('selection is explicit and immutable',()=>{const old={selected:['wifi'],notes:'Запрос'};const next=toggleEngineeringNeed(old,'cooling');assert.deepEqual(next,{selected:['wifi','cooling'],notes:'Запрос'});assert.deepEqual(old,{selected:['wifi'],notes:'Запрос'});});
test('deselect only the selected option',()=>{assert.deepEqual(toggleEngineeringNeed({selected:['wifi','cooling']},'wifi').selected,['cooling']);});
test('summary follows group order, deduplicates and trims',()=>{assert.deepEqual(engineeringNeedsSummary({selected:['wifi','freshAir','wifi'],notes:'  уточнить  '}),[{label:'Микроклимат',value:'Свежий воздух'},{label:'Связь и мультимедиа',value:'Wi-Fi во всех помещениях'},{label:'Дополнительные пожелания',value:'уточнить'}]);});
test('working at home triggers light, power and connection hints',()=>{const hints=engineeringHints({habits:['work']});assert.ok(hints.lighting&&hints.power&&hints.media);assert.equal(hints.water,undefined);});
test('coffee scenario in active room triggers power hint',()=>{const context={rooms:[{roomId:'a',name:'Кухня'}],equipmentRooms:[{room_id:'a',details:{scenarios:['Кофе и чай']}}]};assert.match(engineeringHints(context).power,/кофейной/);});
test('deleted groups do not trigger recommendations',()=>{assert.deepEqual(engineeringHints({equipmentRooms:[{room_id:'old',details:{scenarios:['Кофе и чай','Работа']},equipment:[{name:'Телевизор'}]}]}),{});});
test('previous renovation changes climate hint',()=>{assert.match(engineeringHints({condition:'livedIn'}).climate,/существующее/);});
test('private house climate question takes priority',()=>{assert.match(engineeringHints({objectType:'house',condition:'livedIn'}).climate,/дома/);});
test('bedroom and bathroom suggest relevant questions without selecting anything',()=>{const input={rooms:[{roomId:'a',name:'Спальня'},{roomId:'b',name:'С/У'}]};const before=structuredClone(input);const result=engineeringHints(input);assert.ok(result.climate&&result.water&&result.automation);assert.deepEqual(input,before);});
test('media depends on real scenario or equipment',()=>{const hints=engineeringHints({rooms:[{roomId:'a',name:'Гостиная'}],equipmentRooms:[{room_id:'a',equipment:[{name:'Телевизор'}]}]});assert.ok(hints.media);assert.equal(hints.lighting,undefined);});
