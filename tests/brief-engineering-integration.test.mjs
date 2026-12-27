import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyBriefData } from '../lib/brief-entry.ts';
import { createBriefFile, parseBriefFile } from '../lib/brief-file.ts';
import { reconcileRoomLinks } from '../lib/room-links.ts';
import { applyEditorToDraft } from '../lib/store/editor-drafts.ts';
const A='11d7c348-9ed1-4a19-99d7-ff10775b00a1';
const needs={selected:['freshAir','wifi','dimming'],notes:'Прохладнее в спальне'};
const premises={rooms:[{roomId:A,name:'Спальня',order:1}]};
const engineering={needs,heatingSystem:[{id:1,system:'Радиатор',rooms:[A]}]};
const state=()=>({...emptyBriefData(),premisesData:premises,engineeringData:engineering,lastStep:8});
test('portable v9 retains needs, draft and a pending legacy editor',()=>{
 const data={...state(),drafts:{engineeringData:{...engineering,needs:{...needs,notes:'Незавершённое уточнение'}}},editorDraft:{section:'engineeringData',value:{category:'electricSystem',id:2,system:'',rooms:[A],isNew:true}}};
 const result=parseBriefFile(createBriefFile(data));assert.equal(result.fileVersion,9);assert.equal(result.storageVersion,5);assert.deepEqual(result.data,data);
});
test('v8 file imports without inventing needs',()=>{
 const old={...state(),engineeringData:{heatingSystem:engineering.heatingSystem}};const file=JSON.parse(createBriefFile(old));file.fileVersion=8;
 assert.deepEqual(parseBriefFile(JSON.stringify(file)).data,old);
});
test('unknown need IDs are rejected',()=>{
 const file=JSON.parse(createBriefFile(state()));file.data.engineeringData.needs.selected=['unknown'];assert.throws(()=>parseBriefFile(JSON.stringify(file)));
});
test('room reconciliation preserves general needs and existing references',()=>{
 const data=state();const next=reconcileRoomLinks(data,{rooms:[{...premises.rooms[0],name:'Главная спальня'}]});assert.deepEqual(next.engineeringData,engineering);
 const removed=reconcileRoomLinks(data,{rooms:[]});assert.deepEqual(removed.engineeringData.needs,needs);assert.match(removed.engineeringData.heatingSystem[0].rooms[0],/^unresolved:/);
});
test('applying an existing system editor keeps needs',()=>{
 const editorDraft={section:'engineeringData',value:{category:'electricSystem',id:2,system:'Розетки',rooms:[A],isNew:true}};const next={...engineering,electricSystem:[{id:2,system:'Розетки',rooms:[A]}]};
 const result=applyEditorToDraft({drafts:{engineeringData:engineering},editorDraft},'engineeringData',next);assert.deepEqual(result.drafts.engineeringData.needs,needs);assert.equal(result.editorDraft,null);
});
