import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildBriefReview, reviewNextStep } from '../lib/brief-review.ts';
const room = (roomId, name, order=1) => ({ roomId, name, order });
const rows = result => result.sections.flatMap(s => s.groups.flatMap(g=>g.rows));

test('eight sections remain present for empty confirmed answers',()=>{
 const r=buildBriefReview({}); assert.equal(r.sections.length,8); assert.equal(r.questions.length,0); assert.equal(r.links.length,0); assert.equal(r.empty,r.total); assert.equal(r.answered,0);
});
test('empty optional topics are distinct from explicit uncertainty',()=>{
 const r=buildBriefReview({commonData:{objectType:'apartment',areaUnknown:true,budget:'unknown'}}); assert.deepEqual(r.questions.map(q=>q.id),['object.area','object.budget']); assert.ok(r.sections[0].emptyTopics.some(t=>t.id==='object.timing'));
});
test('drafts never replace confirmed snapshots in review',()=>{
 const r=buildBriefReview({commonData:{area:75},drafts:{commonData:{areaUnknown:true}}}); assert.ok(!r.questions.some(q=>q.id==='object.area'));
});
test('supplied domain summary rows preserve values including multiline text',()=>{
 const r=buildBriefReview({}, {1:[{label:'Пожелания',value:'Первая строка\nВторая строка'}]}); assert.equal(rows(r)[0].value,'Первая строка\nВторая строка');
});
test('duplicate room names retain different IDs and order',()=>{
 const r=buildBriefReview({premisesData:{rooms:[room('a','Спальня',1),room('b','Спальня',2)]},constructionData:{floor:[{type:'Паркет',material:'Дуб',rooms:['b']}]}}); assert.equal(r.links.length,0); assert.equal(r.sections[5].groups[0].rows[0].value,'2. Спальня');
});
test('renamed rooms display current labels for finishes and systems',()=>{
 const r=buildBriefReview({premisesData:{rooms:[room('a','Кухня-гостиная',1)]},constructionData:{floor:[{type:'Паркет',material:'Дуб',rooms:['a']}]},engineeringData:{electricSystem:[{id:1,system:'Розетки',rooms:['a']}]}}); assert.equal(r.links.length,0); assert.equal(r.sections[5].groups[0].rows[0].value,'1. Кухня-гостиная'); assert.equal(r.sections[7].groups[0].rows[0].value,'1. Кухня-гостиная');
});
test('missing and deleted references remain visible without duplicate warnings for repeated refs',()=>{
 const r=buildBriefReview({constructionData:{walls:[{type:'Краска',material:'Белая',rooms:['unresolved:Удалено помещение','unresolved:Удалено помещение','missing']}]}}); assert.equal(r.links.length,1); assert.match(r.links[0].detail,/Удалено помещение/); assert.match(r.links[0].detail,/Помещение не найдено/); assert.equal(r.links[0].step,6); assert.match(r.sections[5].groups[0].rows[0].value,/Требуется уточнить/);
});
test('unassigned systems and finish records request scope clarification',()=>{
 const r=buildBriefReview({constructionData:{ceiling:[{type:'ГКЛ',material:'',rooms:[]}]},engineeringData:{heatingSystem:[{id:1,system:'Радиаторы',rooms:[]}]}}); assert.deepEqual(r.links.map(l=>l.step),[6,8]); assert.ok(r.links.every(l=>l.id.endsWith('.unassigned')));
});
test('undefined finish slots from legacy files are ignored',()=>{
 const r=buildBriefReview({constructionData:{floor:[undefined]}}); assert.equal(r.links.length,0); assert.equal(r.sections[5].groups.length,0);
});
test('orphan equipment and wishes stay visible and are counted only in links',()=>{
 const r=buildBriefReview({equipmentData:{rooms:[{room_id:'removed',room_name:'Кладовая',equipment:[{id:'x',name:'Стеллаж',quantity:2}],details:{notes:'Хранение коробок'}}]}}); assert.equal(r.links.length,1); assert.equal(r.questions.length,0); assert.match(r.sections[6].groups[0].title,/Кладовая/); assert.ok(rows(r).some(row=>row.value.includes('Хранение коробок')));
});
test('empty orphan groups are not flagged',()=>{
 const r=buildBriefReview({equipmentData:{rooms:[{room_id:'removed',room_name:'Кладовая',equipment:[]}]}}); assert.equal(r.links.length,0);
});
test('room area, scenarios, storage, items, prices and descriptions survive review',()=>{
 const r=buildBriefReview({premisesData:{rooms:[room('a','Кухня')]},equipmentData:{rooms:[{room_id:'a',room_name:'Старое имя',details:{area:'18',scenarios:['Готовка'],storage:['Посуда'],notes:'Остров'},equipment:[{id:'a1',name:'Духовой шкаф',quantity:1,category:'Техника',manufacturer:'Марка',price:30000,url:'https://example.com',description:'Встроенный'}]}]}}); const all=JSON.stringify(r.sections[6].groups); for (const v of ['18','Готовка','Посуда','Остров','Духовой шкаф','Техника','Марка','example.com','Встроенный','₽']) assert.ok(all.includes(v),v); assert.match(r.sections[6].groups[0].title,/Кухня/);
});
test('legacy equipment duplicates are deduplicated by ID but unique items stay visible',()=>{
 const r=buildBriefReview({premisesData:{rooms:[{...room('a','Кухня'),equipment:[{id:'x',name:'Чайник'},{id:'y',name:'Старый стол'}]}]},equipmentData:{rooms:[{room_id:'a',room_name:'Кухня',equipment:[{id:'x',name:'Чайник'}]}]}}); assert.equal(rows(r).filter(row=>row.label==='Чайник').length,1); assert.ok(rows(r).some(row=>row.label==='Старый стол'));
});
test('explicit planning questions replace aggregate duplicate indicators',()=>{
 const r=buildBriefReview({demolitionData:{changeDecisions:{planChange:'discuss',windowsChange:'discuss'}}},{},[{id:'plan.discuss.planChange',step:5,title:'Планировка'},{id:'plan.discuss.windowsChange',step:5,title:'Окна'}]); assert.deepEqual(r.questions.map(q=>q.id),['plan.discuss.planChange','plan.discuss.windowsChange']);
});
test('engineering review groups retain chosen named systems separately from supplied needs',()=>{
 const r=buildBriefReview({premisesData:{rooms:[room('a','Кухня')]},engineeringData:{conditioningSystem:[{id:1,system:'Кондиционер',rooms:['a']}] }},{8:[{label:'Микроклимат',value:'Прохлада летом'}]}); assert.equal(r.sections[7].groups.length,2); assert.equal(r.links.length,0); assert.ok(rows(r).some(row=>row.label==='Кондиционер'));
});
test('review does not mutate the input or supplied rows',()=>{
 const data={commonData:{areaUnknown:true},premisesData:{rooms:[room('a','Кухня')]},constructionData:{floor:[{type:'Паркет',material:'Дуб',rooms:['a','a']}]}}; const original=structuredClone(data); const supplied={1:[{label:'Площадь',value:'Не знаю'}]}; const suppliedCopy=structuredClone(supplied); buildBriefReview(data,supplied); assert.deepEqual(data,original); assert.deepEqual(supplied,suppliedCopy);
});
test('return to review is allowed only after a successful export-ready confirmation',()=>{
 assert.equal(reviewNextStep(2,true,true),9); assert.equal(reviewNextStep(2,true,false),3); assert.equal(reviewNextStep(2,false,true),3); assert.equal(reviewNextStep(8,false,true),9);
});
