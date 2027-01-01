import test from 'node:test';
import assert from 'node:assert/strict';
import { getContentProgress } from '../lib/brief-content-progress.ts';
import { buildBriefReview } from '../lib/brief-review.ts';
import { getRoomEquipmentContext } from '../lib/brief-room-context.ts';
import { engineeringRecommendations } from '../lib/engineering-recommendations.ts';
import { roomRecommendations } from '../lib/recommendations/room.ts';
import { lifestyleRecommendations } from '../lib/recommendations/lifestyle.ts';
import { finishRecommendations } from '../lib/recommendations/finishes.ts';
import { buildPdfContent, withExportPrivacy } from '../lib/brief-pdf-content.ts';

const kitchen = { roomId:'a', name:'Кухня', order:4, equipment:[{id:'coffee',name:'Кофемашина'}] };
const state = { premisesData:{rooms:[kitchen]}, equipmentData:{rooms:[]} };
const topics = (s) => getContentProgress(s,7).topics;

test('legacy equipment counts as answered and is present in review', () => {
  const topic = topics(state).find(t=>t.id==='room.a.items');
  assert.equal(topic.status,'answered');
  assert.equal(topic.scope,'4. Кухня');
  const review = buildBriefReview(state);
  assert.equal(review.sections[6].groups[0].rows[0].label,'Кофемашина');
  assert.ok(!review.sections[6].emptyTopics.some(t=>t.id==='room.a.items'));
});
test('current groups replace matching legacy item in review and guidance', () => {
  const updated = {...state, equipmentData:{rooms:[{room_id:'a',room_name:'Кухня',equipment:[{id:'coffee',name:'Чайник'}]}]}};
  const review = buildBriefReview(updated);
  assert.deepEqual(review.sections[6].groups[0].rows.map(r=>r.label),['Чайник']);
  assert.equal(topics(updated).find(t=>t.id==='room.a.items').status,'answered');
});
test('a second matching group contributes items and details', () => {
  const s = {premisesData:{rooms:[{roomId:'a',name:'Кухня'}]},equipmentData:{rooms:[{room_id:'a',equipment:[]},{room_id:'a',details:{scenarios:['Кофе и чай']},equipment:[{id:'x',name:'Чайник'}]}]}};
  assert.equal(topics(s).find(t=>t.id==='room.a.items').status,'answered');
  assert.equal(topics(s).find(t=>t.id==='room.a.scenarios').status,'answered');
});
test('legacy coffee machine informs room and engineering advice', () => {
  const context = getRoomEquipmentContext(kitchen, []);
  assert.ok(roomRecommendations({name:kitchen.name,...context}).some(t=>t.id==='room.coffee'));
  const tips = engineeringRecommendations({rooms:[kitchen],equipmentRooms:[{room_id:'a',...context}]});
  assert.deepEqual(tips.find(t=>t.id==='coffee').rooms.map(r=>r.roomId),['a']);
});
test('orphan equipment never creates recommendations for an active room', () => {
  const room = {roomId:'b',name:'Кухня'};
  const groups = [{room_id:'old',equipment:[{id:'x',name:'Кофемашина'}]}];
  const context = getRoomEquipmentContext(room,groups);
  assert.ok(!roomRecommendations({name:room.name,...context}).some(t=>t.id==='room.coffee'));
  assert.ok(!engineeringRecommendations({rooms:[room],equipmentRooms:groups}).some(t=>t.id==='coffee'));
});
test('explicit no pets overrides legacy yes for lifestyle and finishes', () => {
  const residents = {adults:[],children:[],hasPets:true,petStatus:'no'};
  assert.ok(!lifestyleRecommendations(residents).some(t=>t.id==='lifestyle.pets'));
  assert.ok(!finishRecommendations({residents}).some(t=>t.id==='finish.wear'));
});
test('cleared habit draft does not create lifestyle advice', () => {
  assert.ok(!lifestyleRecommendations({adults:[],children:[],habits:[]},'draft').some(t=>t.id==='lifestyle.focus'));
});
test('basic PDF excludes advice; extended preserves confirmed answers', () => {
  const review=buildBriefReview(state);
  const tips=[{step:7,id:'coffee',title:'Кофе',explanation:'Обсудить место',scopes:['4. Кухня']}];
  const base=buildPdfContent(review,'brief',tips), full=buildPdfContent(review,'extended',tips);
  assert.deepEqual(base.sections,full.sections);
  assert.equal(base.advice.length,0);
  assert.equal(full.advice.length,1);
  assert.equal(withExportPrivacy({hideDetails:true},false).hideDetails,true);
});
