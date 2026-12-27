import test from 'node:test';
import assert from 'node:assert/strict';
import {syncEquipmentRooms, assignUnresolvedEquipment, reconcileRoomLinks} from '../lib/room-links.ts';
import {createBriefFile, parseBriefFile} from '../lib/brief-file.ts';
import {EquipmentBlockSchema} from '../lib/schemas.ts';

const A='11d7c348-9ed1-4a19-99d7-ff10775b00a1', B='11d7c348-9ed1-4a19-99d7-ff10775b00b2';
const rooms=[{roomId:A,name:'Кухня',order:1},{roomId:B,name:'Спальня',order:2}];
const data={rooms:[{room_id:A,room_name:'Кухня',equipment:[{id:'one',name:'Стол',room_id:A}],details:{area:'14,5',storage:['Посуда']}},{room_id:B,room_name:'Спальня',equipment:[],details:{notes:'Тишина'}}]};
const empty=()=>({commonData:null,residentsData:null,premisesData:null,interiorData:null,demolitionData:null,constructionData:null,equipmentData:null,engineeringData:null,drafts:{},editorDraft:null,lastStep:null});

test('rename and reorder preserve room details by ID',()=>{
 const next=syncEquipmentRooms(data,[{...rooms[1],order:1},{...rooms[0],name:'Кухня-гостиная',order:2}]);
 assert.deepEqual(next.rooms[1].details,data.rooms[0].details);assert.deepEqual(next.rooms[0].details,data.rooms[1].details);
 assert.equal(next.rooms[1].room_name,'Кухня-гостиная');
});
test('deleted room with no items retains wishes',()=>{
 const next=reconcileRoomLinks({premisesData:{rooms},constructionData:null,equipmentData:data,engineeringData:null},{rooms:[rooms[0]]});
 assert.deepEqual(next.equipmentData.rooms.find(r=>r.room_id===B).details,data.rooms[1].details);
});
test('moving items leaves old room wishes and target wishes unchanged',()=>{
 const next=assignUnresolvedEquipment(data,A,B,[rooms[1]]);
 assert.deepEqual(next.rooms.find(r=>r.room_id===A).details,data.rooms[0].details);
 assert.equal(next.rooms.find(r=>r.room_id===A).equipment.length,0);
 assert.deepEqual(next.rooms.find(r=>r.room_id===B).details,data.rooms[1].details);
 assert.equal(next.rooms.find(r=>r.room_id===B).equipment[0].room_id,B);
});
test('portable v8 roundtrips confirmed and incomplete area draft',()=>{
 const state={...empty(),premisesData:{rooms},equipmentData:data,drafts:{equipmentData:{rooms:[{...data.rooms[0],details:{area:'14.'}},data.rooms[1]]}}};
 const restored=parseBriefFile(createBriefFile(state));assert.equal(restored.fileVersion,8);assert.deepEqual(restored.data,state);
});
test('v6 import remains unchanged, invalid confirmed area rejected',()=>{
 const old=JSON.parse(createBriefFile({...empty(),equipmentData:{rooms:[{room_id:A,room_name:'Кухня',equipment:[]}]}}));old.fileVersion=6;
 assert.deepEqual(parseBriefFile(JSON.stringify(old)).data,old.data);
 assert.equal(EquipmentBlockSchema.safeParse({rooms:[{...data.rooms[0],details:{area:'14.'}}]}).success,false);
});
