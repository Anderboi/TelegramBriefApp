import test from 'node:test';
import assert from 'node:assert/strict';
import { getContentProgress } from '../lib/brief-content-progress.ts';
const get = (state, step, id) => getContentProgress(state,step).topics.find(t=>t.id===id)?.status;
const room = (id,name,area) => ({roomId:id,name,area});
const group = (id,details,equipment=[]) => ({room_id:id,details,equipment});

test('all eight empty sections invent no addressed themes',()=>{
  for(let step=1;step<=8;step++){
    const p=getContentProgress({},step);assert.equal(p.addressed,0);assert.equal(p.clarify,0);assert.equal(p.empty,p.total);
  }
  assert.equal(getContentProgress({},9).total,0);
});
test('object counts unknown and discuss separately from described themes',()=>{
  const state={commonData:{objectType:'apartment',condition:'bare',area:70,budget:'discuss'}};
  const p=getContentProgress(state,1);assert.deepEqual([p.total,p.answered,p.clarify,p.addressed,p.empty],[6,3,1,4,2]);
});
test('draft overrides entire confirmed section including cleared values',()=>{
  const state={commonData:{objectType:'house',area:120},drafts:{commonData:{areaInput:''}}};assert.equal(getContentProgress(state,1).addressed,0);
});
test('explicit unknown and malformed area are not treated as known',()=>{
  for(const commonData of [{areaUnknown:true,area:50},{areaInput:'0'},{areaInput:'12,'},{area:-1}]) assert.equal(get({commonData},1,'object.area'),'clarify');
  assert.equal(get({commonData:{areaInput:'64,5'}},1,'object.area'),'answered');
});
test('budget amounts and timing respect valid values',()=>{
  assert.equal(get({commonData:{budget:'amount',budgetAmount:'3 500 000'}},1,'object.budget'),'answered');
  assert.equal(get({commonData:{budget:'amount',budgetAmount:'-30'}},1,'object.budget'),'clarify');
  assert.equal(get({commonData:{budget:'unknown',budgetAmount:'50000'}},1,'object.budget'),'clarify');
  assert.equal(get({commonData:{startDate:'2026-02-30'}},1,'object.timing'),'clarify');
  assert.equal(get({commonData:{startDate:'2027-04-02',finalDate:'2027-04-01'}},1,'object.timing'),'clarify');
  assert.equal(get({commonData:{timing:'Весной'}},1,'object.timing'),'answered');
});
test('contacts and optional privacy data do not affect progress',()=>{
  assert.equal(getContentProgress({commonData:{clientName:'Имя',email:'a@b.c',hideDetails:true}},1).addressed,0);
});
test('household, legacy pet answer, and unknown pet status',()=>{
  const state={residentsData:{adults:[{heightInput:''}],children:[{ageInput:'0'}],hasPets:false,habits:['work','study']}};
  assert.deepEqual([getContentProgress(state,2).answered,get(state,2,'life.pets')],[3,'answered']);
  assert.equal(get({residentsData:{...state.residentsData,petStatus:'unknown'}},2,'life.pets'),'clarify');
  assert.equal(get({residentsData:{householdPending:true}},2,'life.household'),'clarify');
});
test('invalid household numeric drafts are open, optional empty fields are allowed',()=>{
  assert.equal(get({residentsData:{adults:[{heightInput:'x'}]}},2,'life.household'),'clarify');
  assert.equal(get({residentsData:{children:[{ageInput:'19'}]}},2,'life.household'),'clarify');
  assert.equal(get({residentsData:{adults:[{heightInput:'175,125'}]}},2,'life.household'),'answered');
});
test('blank starter room does not count, partially named list needs clarification',()=>{
  assert.equal(get({premisesData:{rooms:[room('a',' ')]}},3,'rooms.list'),'empty');
  assert.equal(get({premisesData:{rooms:[room('a','Кухня'),room('b',' ')]}},3,'rooms.list'),'clarify');
  assert.equal(get({premisesData:{rooms:[room('a','Кухня')]}},3,'rooms.list'),'answered');
});
test('one or many choices in a theme have the same weight',()=>{
  const one=getContentProgress({interiorData:{materials:['wood']}},4);
  const many=getContentProgress({interiorData:{materials:['wood','stone','metal','glass','wood']}},4);
  assert.deepEqual(one,many);assert.equal(one.addressed,1);
});
test('planning explicit unset overrides legacy, unknown and discuss are separate',()=>{
  const state={commonData:{condition:'bare'},demolitionData:{planChange:true,changeDecisions:{planChange:'unset',windowsChange:'discuss'},partitionState:'unknown'}};
  assert.equal(get(state,5,'plan.layout'),'empty');assert.equal(get(state,5,'plan.elements'),'clarify');assert.equal(get(state,5,'plan.partitions'),'clarify');
  assert.equal(get({demolitionData:{planChange:false}},5,'plan.layout'),'answered');
});
test('planning topics are condition dependent and prior answers survive',()=>{
  assert.equal(get({commonData:{condition:'finished'}},5,'plan.partitions'),undefined);
  assert.equal(get({commonData:{condition:'livedIn'}},5,'plan.occupancy'),'empty');
  assert.equal(get({commonData:{condition:'finished'},demolitionData:{partitionState:'built'}},5,'plan.partitions'),'answered');
});
test('empty finish rows, optional material choices and duplicate priorities',()=>{
  const state={constructionData:{floor:[undefined,{}, {type:' ',material:''}],walls:[{material:'Краска'}],preferences:{priorities:['easyCare','easyCare']}}};
  assert.equal(getContentProgress(state,6).addressed,2);assert.equal(get(state,6,'finish.floor'),'empty');
});
test('active room themes use ids, not names; old data is separate',()=>{
  const state={premisesData:{rooms:[room('a','Спальня'),room('b','Спальня')]},equipmentData:{rooms:[group('b',{scenarios:['Сон и отдых']}),group('old',{storage:['Книги']})]}};
  const p=getContentProgress(state,7);assert.equal(p.total,9);assert.equal(p.answered,1);assert.equal(p.clarify,1);
  assert.equal(get(state,7,'room.a.scenarios'),'empty');assert.equal(get(state,7,'room.b.scenarios'),'answered');
  assert.equal(get(state,7,'room.unresolved'),'clarify');
});
test('legacy area, explicit clear, and invalid interval',()=>{
  const base={premisesData:{rooms:[room('a','Кухня',24)]}};
  assert.equal(get(base,7,'room.a.area'),'answered');
  assert.equal(get({...base,equipmentData:{rooms:[group('a',{areaRange:{min:'',max:''}})]}},7,'room.a.area'),'empty');
  assert.equal(get({...base,equipmentData:{rooms:[group('a',{areaRange:{min:'28',max:'24'}})]}},7,'room.a.area'),'clarify');
});
test('empty orphan group is ignored and open editor does not count',()=>{
  const state={premisesData:{rooms:[room('a','Кухня')]},equipmentData:{rooms:[group('old',{},[])]},editorDraft:{section:'equipmentData',value:{name:'Мойка',roomId:'a'}}};
  assert.equal(getContentProgress(state,7).addressed,0);assert.equal(getContentProgress(state,7).total,4);
});
test('room draft removal overrides confirmed membership without losing old data',()=>{
  const state={premisesData:{rooms:[room('a','Кухня')]},equipmentData:{rooms:[group('a',{scenarios:['Приготовление еды']})]},drafts:{premisesData:{rooms:[]}}};
  assert.equal(getContentProgress(state,7).answered,0);assert.equal(getContentProgress(state,7).clarify,1);
});
test('engineering group counts selected needs once; systems are distinct',()=>{
  const state={engineeringData:{needs:{selected:['freshAir','warmFloor','freshAir','wifi']},electricSystem:[{system:'Умный дом'},{system:'Электрокарниз'}]}};
  const p=getContentProgress(state,8);assert.deepEqual([p.total,p.addressed,p.answered],[8,3,3]);
  assert.equal(get(state,8,'engineering.climate'),'answered');assert.equal(get(state,8,'engineering.systems'),'answered');
});
test('pure, immutable, and recomputed after an answer is cleared',()=>{
  const state={residentsData:{adults:[],children:[],habits:['reading']}};const copy=structuredClone(state);getContentProgress(state,2);assert.deepEqual(state,copy);
  assert.equal(getContentProgress({...state,drafts:{residentsData:{adults:[],children:[],habits:[]}}},2).addressed,0);
});
