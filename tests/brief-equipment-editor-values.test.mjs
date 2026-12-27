import test from 'node:test';
import assert from 'node:assert/strict';
import { readEquipmentNumber } from '../lib/equipment-editor-values.ts';

test('numeric editing preserves zero and negative values for validation', () => {
  assert.equal(readEquipmentNumber('0'), 0);
  assert.equal(readEquipmentNumber('-120'), -120);
});
test('decimal quantities are not truncated or silently clamped', () => {
  assert.equal(readEquipmentNumber('2.5'), 2.5);
  assert.equal(readEquipmentNumber('.5'), 0.5);
});
test('scientific notation is parsed completely, not as its leading integer', () => {
  assert.equal(readEquipmentNumber('1e3'), 1000);
  assert.equal(readEquipmentNumber('1.2e-3'), 0.0012);
});
test('overflow cannot be written to the local draft', () => {
  for (const value of ['1e309', '-1e309', 'Infinity', '-Infinity', 'NaN']) {
    assert.equal(readEquipmentNumber(value), undefined);
  }
});
test('blank and malformed input are not interpreted as zero', () => {
  for (const value of ['', ' ', '-', '1e', '12abc', '0x10', '12,5']) {
    assert.equal(readEquipmentNumber(value), undefined);
  }
});
test('finite values round-trip through JSON', () => {
  for (const raw of ['0', '1', '2.5', '-1', '1e3', '123456789.12']) {
    const value = readEquipmentNumber(raw);
    assert.equal(JSON.parse(JSON.stringify(value)), value);
  }
});
