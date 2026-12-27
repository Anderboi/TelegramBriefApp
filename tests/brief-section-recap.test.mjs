import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSectionRecap } from '../lib/brief-section-recap.ts';
import { getContentProgress } from '../lib/brief-content-progress.ts';

const sections = ['commonData','residentsData','premisesData','interiorData','demolitionData','constructionData','equipmentData','engineeringData'];
const base = () => ({ drafts: {}, editorDraft: null });
const room = (roomId, name) => ({ roomId, name });
const group = (room_id, scenarios=[], names=[]) => ({ room_id, details: {scenarios}, equipment: names.map(name=>({name})) });

test('unconfirmed and non-forward transitions cannot produce an achievement',()=>{
  assert.equal(buildSectionRecap(base(),1,2),null);
  for (const next of [0,1,3,9]) assert.equal(buildSectionRecap({...base(),commonData:{}},1,next),null);
  for (const step of [0,9,1.5,NaN]) assert.equal(buildSectionRecap({...base(),commonData:{}},step,step+1),null);
});
test('all eight confirmed sections can provide a recap, even when empty',()=>{
  for (const [index,key] of sections.entries()) {
    const step=index+1; const recap=buildSectionRecap({...base(),[key]:{}},step,step+1);
    assert.ok(recap);assert.equal(recap.answered,0);assert.equal(recap.step,step);assert.equal(recap.nextStep,step+1);
    assert.equal(recap.themes.length,0);assert.ok(recap.insight.text);
  }
});
test('a pending draft of the confirmed section blocks the recap',()=>{
  assert.equal(buildSectionRecap({commonData:{area:80},drafts:{commonData:{}}},1,2),null);
});
test('an open editor prevents showing a confirmation',()=>{
  assert.equal(buildSectionRecap({engineeringData:{},editorDraft:{section:'engineeringData'}},8,9),null);
});
test('counts use the same progress rules and separate clarification',()=>{
  const state={commonData:{objectType:'house',condition:'bare',areaUnknown:true,budget:'discuss'}};
  const recap=buildSectionRecap(state,1,2), progress=getContentProgress(state,1);
  assert.equal(recap.total,progress.total);assert.equal(recap.answered,2);assert.equal(recap.clarify,2);
  assert.deepEqual(recap.themes,['Тип жилья','Состояние объекта']);
});
test('lists at most three described topics and retains the remaining count',()=>{
  const recap=buildSectionRecap({commonData:{objectType:'house',condition:'bare',area:100,purpose:'live',budget:'amount',budgetAmount:'1000000',timing:'Весной'}},1,2);
  assert.equal(recap.answered,6);assert.equal(recap.themes.length,3);assert.equal(recap.additionalThemes,3);
});
test('rental and sale insights avoid inventing future residents',()=>{
  for (const purpose of ['rent','sale']) assert.match(buildSectionRecap({commonData:{purpose}},1,2).insight.text,/неизвестны/);
});
test('work, pets and guests provide distinct relevant insights',()=>{
  const work=buildSectionRecap({residentsData:{habits:['work']}},2,3);
  assert.match(work.insight.title,/Рабочее место/);
  assert.match(buildSectionRecap({residentsData:{hasPets:true}},2,3).insight.title,/питомца/);
  assert.match(buildSectionRecap({residentsData:{habits:['cooking','guests']}},2,3).insight.title,/Готовка/);
});
test('explicit unknown or no pets overrides legacy yes',()=>{
  for (const petStatus of ['no','unknown']) assert.doesNotMatch(buildSectionRecap({residentsData:{hasPets:true,petStatus}},2,3).insight.title,/питомца/);
});
test('combined room informs the visual direction, empty name does not',()=>{
  assert.match(buildSectionRecap({premisesData:{rooms:[room('a','Кухня-гостиная')]}},3,4).insight.title,/общего пространства/);
  assert.doesNotMatch(buildSectionRecap({premisesData:{rooms:[room('a',' ')]}},3,4).insight.title,/общего пространства/);
});
test('references inform the next task without treating them as a ready design',()=>{
  assert.match(buildSectionRecap({interiorData:{references:'https://example.com'}},4,5).insight.title,/не готовая планировка/);
});
test('explicit plan keep overrides legacy change',()=>{
  const state={demolitionData:{planChange:true,changeDecisions:{planChange:'keep'}}};
  assert.doesNotMatch(buildSectionRecap(state,5,6).insight.title,/зависит от планировки/);
  state.demolitionData.changeDecisions.planChange='discuss';
  assert.match(buildSectionRecap(state,5,6).insight.title,/зависит от планировки/);
});
test('finish priorities link to everyday use without inflating progress',()=>{
  const one=buildSectionRecap({constructionData:{preferences:{priorities:['easyCare']}}},6,7);
  const many=buildSectionRecap({constructionData:{preferences:{priorities:['easyCare','durability','quiet']}}},6,7);
  assert.match(one.insight.title,/Простой уход/);assert.equal(one.answered,many.answered);
});
test('active room equipment informs engineering, orphan data does not',()=>{
  const state={premisesData:{rooms:[room('a','Кухня')]},equipmentData:{rooms:[group('a',[],['Кофемашина']),group('old',[],['Стиральная машина'])]}};
  assert.match(buildSectionRecap(state,7,8).insight.title,/Кофейная зона/);
  state.equipmentData.rooms=[group('old',['Кофе и чай'],['Кофемашина'])];
  const recap=buildSectionRecap(state,7,8);assert.doesNotMatch(recap.insight.title,/Кофейная зона/);assert.equal(recap.clarify,1);assert.equal(recap.answered,0);
});
test('unconfirmed room edits cannot change confirmed recap evidence',()=>{
  const state={premisesData:{rooms:[room('a','Кухня')]},equipmentData:{rooms:[group('a',['Кофе и чай'])]},drafts:{premisesData:{rooms:[room('b','Кабинет')]}}};
  assert.match(buildSectionRecap(state,7,8).insight.title,/Кофейная зона/);
});
test('engineering recap explicitly avoids claiming technical readiness',()=>{
  const recap=buildSectionRecap({engineeringData:{needs:{selected:['wifi','charging']}}},8,9);
  assert.equal(recap.answered,2);assert.match(recap.insight.text,/не означает/);
});
test('building and rendering data for a recap does not mutate the source',()=>{
  const state={...base(),premisesData:{rooms:[room('a','Кухня')]},equipmentData:{rooms:[group('a',['Кофе и чай'],['Кофемашина'])]}};
  const before=structuredClone(state);const result=buildSectionRecap(state,7,8);
  assert.deepEqual(state,before);assert.deepEqual(result,buildSectionRecap(state,7,8));
});
