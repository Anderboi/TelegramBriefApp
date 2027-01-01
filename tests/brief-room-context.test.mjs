import test from 'node:test';
import assert from 'node:assert/strict';
import { getRoomEquipmentContext } from '../lib/brief-room-context.ts';

const item = (id, name) => ({ id, name });

test('legacy-only items remain visible', () => {
  const room = { roomId: 'a', equipment: [item('x', 'Кофемашина')] };
  assert.deepEqual(getRoomEquipmentContext(room, []).equipment, room.equipment);
});
test('current item takes precedence by ID, unique legacy items remain', () => {
  const room = { roomId: 'a', equipment: [item('x', 'Старое'), item('y', 'Диван')] };
  const groups = [{ room_id: 'a', equipment: [item('x', 'Новое')] }];
  assert.deepEqual(getRoomEquipmentContext(room, groups).equipment, [item('x', 'Новое'), item('y', 'Диван')]);
});
test('same room name does not merge IDs; orphan excluded from active room', () => {
  const room = { roomId: 'a', name: 'Спальня' };
  const groups = [{ room_id: 'b', room_name: 'Спальня', equipment: [item('x', 'Кровать')] }, { room_id: 'old', equipment: [item('y', 'Стол')] }];
  assert.deepEqual(getRoomEquipmentContext(room, groups).equipment, []);
});
test('multiple groups preserve all items and first defined details', () => {
  const room = { roomId: 'a' };
  const details = { scenarios: ['Работа'] };
  const groups = [{ room_id: 'a', equipment: [item('x','Стол')] }, { room_id: 'a', details, equipment: [item('y','Монитор')] }];
  assert.deepEqual(getRoomEquipmentContext(room, groups), { details, equipment: [item('x','Стол'), item('y','Монитор')] });
});
test('an intentionally empty details object wins over later groups', () => {
  assert.deepEqual(getRoomEquipmentContext({ roomId:'a' }, [{ room_id:'a', details:{} }, { room_id:'a', details:{notes:'Старое'} }]).details, {});
});
test('structural inputs without IDs are supported without false deduplication', () => {
  const room = { roomId:'a', equipment:[{name:'Лампа'}] };
  const groups = [{ room_id:'a', equipment:[{name:'Лампа'}] }];
  assert.equal(getRoomEquipmentContext(room, groups).equipment.length, 2);
});
test('read-only view does not mutate stored data', () => {
  const room = { roomId:'a', equipment:[item('x','Лампа')] };
  const groups = [{ room_id:'a', details:{notes:'Пожелание'}, equipment:[item('y','Кресло')] }];
  const before = structuredClone({room,groups});
  getRoomEquipmentContext(room,groups).equipment.push(item('z','Диван'));
  assert.deepEqual({room,groups},before);
});
