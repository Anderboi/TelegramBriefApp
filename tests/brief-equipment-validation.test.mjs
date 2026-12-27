import test from 'node:test';
import assert from 'node:assert/strict';
import { EquipmentSchema } from '../lib/schemas.ts';
const item = { id: 'item-1', name: 'Стол', room_id: 'room-1' };
const valid = (fields) => EquipmentSchema.safeParse({...item, ...fields}).success;

test('zero price and absent optional fields remain valid', () => {
  assert.equal(valid({price: 0}), true);
  assert.equal(valid({}), true);
  assert.equal(valid({quantity: 1, url: ''}), true);
});
test('non-finite and negative prices are rejected', () => {
  for (const price of [Infinity, -Infinity, NaN, -1]) assert.equal(valid({price}), false);
});
test('quantity is finite and positive', () => {
  for (const quantity of [0, -1, Infinity, -Infinity, NaN]) assert.equal(valid({quantity}), false);
  assert.equal(valid({quantity: 2}), true);
  assert.equal(valid({quantity: 1.5}), true); // existing fractional values are not invalidated
});
test('URL validation remains compatible with existing confirmed data', () => {
  assert.equal(valid({url: 'https://example.com/item'}), true);
  assert.equal(valid({url: 'not a URL'}), false);
  assert.equal(valid({url: ''}), true);
});
