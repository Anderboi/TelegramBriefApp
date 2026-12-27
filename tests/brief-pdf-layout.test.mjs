import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBriefReview } from '../lib/brief-review.ts';
import { buildPdfContent } from '../lib/brief-pdf-content.ts';
import { compactPdfField, printableText, unansweredPdfRows, webLink } from '../lib/brief-pdf-layout.ts';

test('compact rows only contain bounded single-line source fields', () => {
  assert.equal(compactPdfField({label:'Площадь',value:'86 м²'}),true);
  for (const value of ['Первая\nВторая','а'.repeat(29),'x '.repeat(50)]) assert.equal(compactPdfField({label:'Пожелания',value}),false);
  assert.equal(compactPdfField({label:'а'.repeat(45),value:'Да'}),false);
});
test('long unbroken text retains all characters with invisible break opportunities', () => {
  const raw = 'https://example.com/'+'а'.repeat(120)+'?q=1\nКомментарий · ' + '🏠'.repeat(50);
  const out = printableText(raw);
  assert.ok(out.includes('\u200b'));
  assert.equal(out.replace(/\u200b/g,''),raw);
  assert.ok(out.split(/\s|\u200b/u).every(s=>Array.from(s).length<=32));
});
test('short and multiline text stays unchanged including delimiters', () => {
  const raw = 'Марка · модель\nДуб — натуральный';
  assert.equal(printableText(raw),raw);
});
test('only HTTP and HTTPS links are clickable',()=>{
  assert.equal(webLink('https://example.com/a?x=1&y=2'),'https://example.com/a?x=1&y=2');
  assert.equal(webLink('http://example.com'),'http://example.com');
  for (const url of ['javascript:alert(1)','file:///secret','data:text/html,test','не ссылка']) assert.equal(webLink(url),undefined);
});
test('equipment metadata has separately labelled values and preserves the original flat summary',()=>{
  const item = {id:'one',name:'Диван',category:'Мебель',quantity:2,manufacturer:'Марка · серия',price:0,url:'https://example.com/one',description:'Длинный текст\nВторая строка · деталь'};
  const state = {premisesData:{rooms:[{roomId:'a',name:'Гостиная',order:1}]},equipmentData:{rooms:[{room_id:'a',room_name:'Гостиная',equipment:[item]}]}};
  const old = structuredClone(state);
  const row = buildBriefReview(state).sections[6].groups[0].rows[0];
  assert.deepEqual(row.equipmentDetails.map(d=>d.label),['Категория','Количество','Производитель','Стоимость','Ссылка','Описание']);
  assert.equal(row.equipmentDetails.find(d=>d.label==='Стоимость').value,'0 ₽');
  assert.equal(row.equipmentDetails.find(d=>d.kind==='url').value,item.url);
  assert.equal(row.equipmentDetails.at(-1).value,item.description);
  assert.equal(row.value,row.equipmentDetails.map(d=>d.value).join(' · '));
  assert.deepEqual(state,old);
});
test('equipment with missing metadata is not assigned default answers',()=>{
  const result=buildBriefReview({premisesData:{rooms:[{roomId:'a',name:'Кухня',equipment:[{id:'a',name:'Стол'}]}]}});
  const row=result.sections[6].groups[0].rows[0];
  assert.deepEqual(row.equipmentDetails,[]);assert.equal(row.value,'Подробности не указаны');
});
test('missing themes grouped by real room scope with duplicate names kept separate',()=>{
  const review=buildBriefReview({premisesData:{rooms:[{roomId:'a',name:'Спальня',order:1},{roomId:'b',name:'Спальня',order:2}]}});
  const rows=unansweredPdfRows(review.sections[6]);
  assert.deepEqual(rows.map(r=>r.label),['1. Спальня','2. Спальня']);
  assert.equal(rows.map(r=>r.value.split('; ').length).reduce((a,b)=>a+b,0),review.sections[6].emptyTopics.length);
  assert.deepEqual(unansweredPdfRows({...review.sections[6],emptyTopics:[]}),[]);
});
test('new layout metadata is equally available to both export variants',()=>{
 const review=buildBriefReview({premisesData:{rooms:[{roomId:'a',name:'Кухня',equipment:[{id:'a',name:'Стол',quantity:1}]}]}});
 assert.deepEqual(buildPdfContent(review,'brief').sections,buildPdfContent(review,'extended').sections);
});
