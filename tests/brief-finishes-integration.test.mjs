import test from 'node:test';
import assert from 'node:assert/strict';
import { createBriefFile, parseBriefFile } from '../lib/brief-file.ts';
import { emptyBriefData } from '../lib/brief-entry.ts';
import { reconcileRoomLinks } from '../lib/room-links.ts';
import { getBriefRecommendations } from '../lib/recommendations/index.ts';
const blank = {floor:[],walls:[],ceiling:[]};
const preferences = {priorities:['easyCare','repair'],notes:'Локальный ремонт'};
const id='11d7c348-9ed1-4a19-99d7-ff10775b00a1';
test('v5 portable file retains old sections and step',()=>{
  const state={...emptyBriefData(),constructionData:blank,lastStep:6};
  const old=JSON.parse(createBriefFile(state));old.fileVersion=5;
  const restored=parseBriefFile(JSON.stringify(old));assert.equal(restored.fileVersion,6);assert.equal(restored.storageVersion,5);assert.deepEqual(restored.data,state);
});
test('confirmed and draft preferences round trip independently',()=>{
  const state={...emptyBriefData(),constructionData:{...blank,preferences},drafts:{constructionData:{...blank,preferences:{priorities:[],notes:'Черновик'}}}};
  assert.deepEqual(parseBriefFile(createBriefFile(state)).data,state);
});
test('unknown priority rejects file',()=>{const file=JSON.parse(createBriefFile({...emptyBriefData(),constructionData:blank}));file.data.constructionData.preferences={priorities:['invalid']};assert.throws(()=>parseBriefFile(JSON.stringify(file)));});
test('room rename keeps preferences and room references',()=>{
  const premisesData={rooms:[{roomId:id,name:'Кухня',order:1}]};
  const constructionData={...blank,preferences,floor:[{type:'',material:'Камень',rooms:[id]}]};
  const state={premisesData,constructionData,equipmentData:null,engineeringData:null};
  const updated=reconcileRoomLinks(state,{rooms:[{...premisesData.rooms[0],name:'Кухня-гостиная'}]});
  assert.deepEqual(updated.constructionData.preferences,preferences);assert.deepEqual(updated.constructionData.floor[0].rooms,[id]);
});
test('effective draft wins for recommendations even when empty',()=>{
  const state={...emptyBriefData(),constructionData:{...blank,preferences},drafts:{constructionData:blank}};
  assert.deepEqual(getBriefRecommendations(state,6),[]);
  assert.deepEqual(getBriefRecommendations({...state,drafts:{}},6).map(r=>r.id),['finish.wear','finish.repair']);
});

test('new priority and earlier overflow remain readable',()=>{const state={...emptyBriefData(),constructionData:{...blank,preferences:{priorities:['safeWalk','easyCare','repair']}},drafts:{constructionData:{...blank,preferences:{priorities:['easyCare','durability','moisture','repair']}}}};assert.deepEqual(parseBriefFile(createBriefFile(state)).data,state);});

test('new priorities and legacy values remain distinct on portable roundtrip',()=>{const state={...emptyBriefData(),constructionData:{...blank,preferences:{priorities:['natural','ecology']}},drafts:{constructionData:{...blank,preferences:{priorities:['moisture','safeWalk']}}}};assert.deepEqual(parseBriefFile(createBriefFile(state)).data,state);});
