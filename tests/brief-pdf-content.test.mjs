import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBriefReview } from '../lib/brief-review.ts';
import { buildPdfContent, mergePdfAdvice, withExportPrivacy } from '../lib/brief-pdf-content.ts';

const state = () => ({ commonData: { objectType: 'apartment', condition: 'unknown', areaUnknown: true, budget: 'discuss' }, premisesData: { rooms: [{ roomId: 'a', name: 'Кухня', order: 1, equipment: [{ id: 'legacy', name: 'Чайник', price: 1000 }] }] }, equipmentData: { rooms: [{ room_id: 'a', room_name: 'Старое название', equipment: [{ id: 'item', name: 'Кофемашина', quantity: 1, category: 'Техника', price: 20000, url: 'https://example.com/item', description: 'Цвет белый', manufacturer: 'Марка' }] }, { room_id: 'removed', room_name: 'Кладовая', equipment: [], details: { notes: 'Сохранить полку' } }] }, engineeringData: { heatingSystem: [{ id: 1, system: 'Радиатор', rooms: ['unresolved:Удалено помещение'] }] }, constructionData: { floor: [{ type: 'Доска', material: 'Дуб', rooms: [] }] } });
const tips = [{ step: 7, id: 'coffee', title: 'Кофе', explanation: 'Уточнить подключения', scopes: ['1. Кухня'] }, { step: 7, id: 'coffee', title: 'Кофе', explanation: 'Уточнить подключения', scopes: ['2. Гостиная'] }];
const review = () => buildBriefReview(state(), { 1: [{ label: 'Тип жилья', value: 'Квартира' }] });

test('both variants contain the same confirmed answers', () => {
  const r = review(); const a = buildPdfContent(r, 'brief', tips); const b = buildPdfContent(r, 'extended', tips);
  assert.equal(a.sections.length, 8); assert.deepEqual(a.sections,b.sections); assert.deepEqual(a.questions,b.questions); assert.deepEqual(a.links,b.links); assert.deepEqual(a.unanswered,b.unanswered);
  assert.equal(a.advice.length,0); assert.equal(b.advice.length,1);
});
test('explicit uncertainty, unassigned links and missing topics are distinct', () => {
  const c = buildPdfContent(review(),'brief');
  assert.ok(c.questions.some(r=>r.label.includes('Бюджет'))); assert.ok(c.questions.some(r=>r.label.includes('Площадь')));
  assert.ok(c.links.some(r=>r.label.includes('Радиатор'))); assert.ok(c.links.some(r=>r.label.includes('Дуб'))); assert.ok(c.links.some(r=>r.label.includes('Кладовая')));
  assert.ok(c.unanswered.some(r=>r.label==='Объект' && r.value.includes('Сроки')));
  assert.ok(!c.unanswered.some(r=>r.label==='Объект' && r.value.includes('Бюджет')));
});
test('equipment details including price URL and legacy items survive', () => {
  const c = buildPdfContent(review(),'brief'); const rows = c.sections[6].groups.flatMap(g=>g.rows);
  const item = rows.find(r=>r.label==='Кофемашина');
  for(const value of ['Техника','1 шт.','Марка','₽','https://example.com/item','Цвет белый']) assert.ok(item.value.includes(value));
  assert.ok(rows.some(r=>r.label==='Чайник')); assert.ok(rows.some(r=>r.value==='Сохранить полку'));
});
test('advice is merged by actual rule and distinct explanation', () => {
  const list = mergePdfAdvice([...tips, tips[0], { ...tips[0], explanation: 'Иная подсказка' }, { ...tips[0], step: 8 }]);
  assert.equal(list.length,3); assert.deepEqual(list[0].scopes,['1. Кухня','2. Гостиная']);
});
test('export privacy is opt-in and cannot undo original privacy choice', () => {
  const original = { hideDetails: false, clientName: 'Имя', goal: 'Цель' };
  assert.equal(withExportPrivacy(original,true).hideDetails,true); assert.equal(original.hideDetails,false);
  assert.equal(withExportPrivacy(original,false).hideDetails,false); assert.equal(withExportPrivacy({hideDetails:true},false).hideDetails,true);
  assert.equal(withExportPrivacy(original,true).goal,'Цель');
});
test('no mutation to review, answers or advice', () => {
  const data=state(); const before=structuredClone(data);const r=buildBriefReview(data); const beforeReview=structuredClone(r); const beforeTips=structuredClone(tips);
  buildPdfContent(r,'extended',tips); assert.deepEqual(data,before);assert.deepEqual(r,beforeReview);assert.deepEqual(tips,beforeTips);
});
test('empty review keeps eight sections and does not imply no needs', () => {
  const c=buildPdfContent(buildBriefReview({}),'brief'); assert.equal(c.sections.length,8);assert.equal(c.questions.length,0);assert.equal(c.links.length,0);assert.ok(c.unanswered.length>0);
});
