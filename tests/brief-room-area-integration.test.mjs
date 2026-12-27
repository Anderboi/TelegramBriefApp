import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentBlockSchema } from '../lib/schemas.ts';
import { createBriefFile, parseBriefFile } from '../lib/brief-file.ts';
import { syncEquipmentRooms } from '../lib/room-links.ts';
const id='11d7c348-9ed1-4a19-99d7-ff10775b00a1';
const rooms=[{roomId:id,name:'Кухня',order:1}];
const equipment=details=>({rooms:[{room_id:id,room_name:'Кухня',equipment:[],details}]});
const empty=()=>({commonData:null,residentsData:null,premisesData:{rooms},interiorData:null,demolitionData:null,constructionData:null,equipmentData:null,engineeringData:null,drafts:{},editorDraft:null,lastStep:7});
test('confirmed ranges validate, invalid raw ranges remain drafts',()=>{
 const confirmed=equipment({areaRange:{min:'18,5',max:'24'}});assert.ok(EquipmentBlockSchema.safeParse(confirmed).success);
 for(const range of [{min:'24',max:'18'},{min:'24',max:''}])assert.equal(EquipmentBlockSchema.safeParse(equipment({areaRange:range})).success,false);
 const state={...empty(),equipmentData:confirmed,drafts:{equipmentData:equipment({areaRange:{min:'18,',max:'24'}})}};
 const decoded=parseBriefFile(createBriefFile(state));assert.equal(decoded.fileVersion,9);assert.deepEqual(decoded.data,state);
});
test('v7 exact area imports unchanged',()=>{const state={...empty(),equipmentData:equipment({area:'24'})};const old=JSON.parse(createBriefFile(state));old.fileVersion=7;assert.deepEqual(parseBriefFile(JSON.stringify(old)).data,state);});
test('range retained on rename and removal',()=>{const data=equipment({areaRange:{min:'18',max:'24'}});assert.deepEqual(syncEquipmentRooms(data,[{...rooms[0],name:'Кухня-гостиная'}]).rooms[0].details,data.rooms[0].details);assert.deepEqual(syncEquipmentRooms(data,[]).rooms[0].details,data.rooms[0].details);});
