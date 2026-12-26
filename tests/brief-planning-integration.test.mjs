import test from 'node:test';
import assert from 'node:assert/strict';
import { createBriefFile, parseBriefFile } from '../lib/brief-file.ts';
import { emptyBriefData } from '../lib/brief-entry.ts';
import { getNavigationState, resolveBriefStep, SUMMARY_STEP, TOTAL_STEPS } from '../lib/brief-navigation.ts';
import { migrateBriefState } from '../lib/store/migrations.ts';

test('v5 file preserves distinct planning and finish snapshots',()=>{
 const state={...emptyBriefData(),demolitionData:{partitionState:'partial',changeDecisions:{planChange:'discuss'},planChangeInfo:'Новые перегородки'},constructionData:{floor:[],walls:[],ceiling:[]},drafts:{demolitionData:{changeDecisions:{preparationChange:'change'},preparationChangeInfo:'Проверить стяжку'}},lastStep:5};
 const restored=parseBriefFile(createBriefFile(state));assert.equal(restored.fileVersion,6);assert.equal(restored.storageVersion,5);assert.deepEqual(restored.data,state);
});
test('v4 combined step maps to planning or finishes without changing data',()=>{
 for(const pending of [true,false]){
  const state={...emptyBriefData(),demolitionData:pending?null:{windowsChange:true,windowsType:'Новые'},lastStep:5};
  const old=JSON.parse(createBriefFile(state));old.fileVersion=4;old.storageVersion=4;
  const restored=parseBriefFile(JSON.stringify(old));assert.equal(restored.data.lastStep,pending?5:6);assert.deepEqual(restored.data.demolitionData,state.demolitionData);
  assert.deepEqual(migrateBriefState(state,4),{...state,lastStep:pending?5:6});
 }
});
test('eight sections complete independently and editors use new numbers',()=>{
 const state={...emptyBriefData(),commonData:{},residentsData:{},premisesData:{},interiorData:{},demolitionData:{},constructionData:{},equipmentData:{},engineeringData:{}};
 assert.equal(TOTAL_STEPS,8);assert.equal(SUMMARY_STEP,9);assert.equal(getNavigationState(state).canExport,true);
 assert.equal(getNavigationState({...state,demolitionData:null}).firstIncomplete,5);
 assert.equal(getNavigationState({...state,constructionData:null}).firstIncomplete,6);
 assert.equal(resolveBriefStep(1,{...state,editorDraft:{section:'equipmentData',value:{}}}),7);
});
test('invalid planning values cannot be imported',()=>{
 for(const demolitionData of [{partitionState:'invalid'},{changeDecisions:{preparationChange:'invalid'}},{changeDecisions:{unknown:'keep'}}])assert.throws(()=>createBriefFile({...emptyBriefData(),demolitionData}));
});
