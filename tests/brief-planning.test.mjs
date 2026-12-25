import test from 'node:test';
import assert from 'node:assert/strict';
import { visiblePlanningKeys, planningSummary, readChangeDecision, countPlannedChanges, planningProfile } from '../lib/planning-options.ts';
import { migrateLegacyStep } from '../lib/brief-step-migration.ts';
import { planningRecommendations } from '../lib/recommendations/planning.ts';
test('bare object starts with just relevant basic questions',()=>{
 assert.deepEqual(visiblePlanningKeys('bare',{}),['planChange','entranceDoorChange','windowsChange']);
});
test('prepared and renovated objects have different questions',()=>{
 assert.ok(visiblePlanningKeys('prepared',{}).includes('preparationChange'));
 assert.ok(!visiblePlanningKeys('prepared',{}).includes('existingFinishChange'));
 assert.ok(visiblePlanningKeys('livedIn',{}).includes('existingFinishChange'));
 assert.ok(visiblePlanningKeys('finished',{}).includes('internalDoorsChange'));
 assert.ok(!visiblePlanningKeys('finished',{}).includes('furnitureDemolition'));
 assert.ok(visiblePlanningKeys('livedIn',{}).includes('furnitureDemolition'));
});
test('unknown condition never invents a renovation',()=>{
 assert.equal(planningProfile(undefined).title,'Состояние пока неизвестно');
 assert.deepEqual(planningSummary({}),[]);
 assert.equal(countPlannedChanges({}),0);
});
test('prior explicit and meaningful legacy answers remain visible',()=>{
 const old={furnitureDemolition:true,windowsType:'Старый комментарий',changeDecisions:{preparationChange:'discuss'}};
 const before=structuredClone(old);
 const keys=visiblePlanningKeys('bare',old);
 assert.ok(keys.includes('furnitureDemolition'));assert.ok(keys.includes('preparationChange'));assert.deepEqual(old,before);
});
test('explicit overrides and unset do not export stale instructions',()=>{
 const data={planChange:true,planChangeInfo:'Перенос',changeDecisions:{planChange:'unset',existingFinishChange:'discuss'},existingFinishChangeInfo:'Проверить паркет'};
 assert.equal(readChangeDecision(data,'planChange'),'unset');assert.equal(countPlannedChanges(data),0);
 assert.deepEqual(planningSummary(data),[{label:'Существующие покрытия',value:'Обсудить с дизайнером. Проверить паркет'}]);
});
test('bare partition answers and preservation notes are in summary',()=>{
 assert.deepEqual(planningSummary({partitionState:'none',preserveNotes:' Дверь ',occupancyDuringRepair:'partly'}).map(x=>x.value),['Нет перегородок','Частично','Дверь']);
});
test('scenario tips are distinct and never mutate data',()=>{
 const data={changeDecisions:{planChange:'discuss'}};const before=structuredClone(data);
 assert.deepEqual(planningRecommendations(data,{condition:'bare'}).map(x=>x.id),['planning.layout','planning.bare']);
 assert.deepEqual(planningRecommendations({}, {condition:'livedIn'}).map(x=>x.id),['planning.preserve']);assert.deepEqual(data,before);
});
test('legacy before-interior step indexes map to their original sections',()=>{
 assert.deepEqual([1,2,3,4,5,6,7,8].map(s=>migrateLegacyStep(s,'beforeInterior',true)),[1,2,3,5,6,7,8,9]);
});
test('combined step resume selects unfinished planning or finishes',()=>{
 assert.equal(migrateLegacyStep(5,'combined',true),5);assert.equal(migrateLegacyStep(5,'combined',false),6);
 assert.deepEqual([1,2,3,4,6,7,8].map(s=>migrateLegacyStep(s,'combined',false)),[1,2,3,4,7,8,9]);
 assert.equal(migrateLegacyStep(null,'combined',false),null);
});
