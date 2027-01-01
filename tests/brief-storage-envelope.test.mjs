import test from 'node:test';
import assert from 'node:assert/strict';
import { assertStorageEnvelope } from '../lib/store/storage-envelope.ts';
const encode = (state, version = 5) => JSON.stringify({ state, version });
test('accepts current and known legacy envelopes', () => {
  for (const version of [0, 1, 2, 3, 4, 5]) {
    assert.doesNotThrow(() => assertStorageEnvelope(encode({ drafts: {} }, version), 5));
  }
});
test('rejects malformed JSON and invalid state shapes', () => {
  for (const raw of ['{', 'null', '[]', '{}', '{"version":5}', encode(null), encode([]), encode('text'), encode({})]) {
    assert.throws(() => assertStorageEnvelope(raw, 5));
  }
});
test('rejects missing, noninteger, or unsupported versions', () => {
  for (const version of [null, '5', -1, 5.5, 6]) assert.throws(() => assertStorageEnvelope(encode({ drafts: {} }, version), 5));
  assert.throws(() => assertStorageEnvelope('{"state":{"drafts":{}}}', 5));
});
test('rejects prototype-related keys at any depth', () => {
  for (const key of ['__proto__', 'constructor', 'prototype']) {
    assert.throws(() => assertStorageEnvelope(`{"version":5,"state":{"drafts":{"${key}":{}}}}`, 5));
  }
});
test('does not enforce answer validity or rewrite the original JSON', () => {
  const raw = encode({ drafts: { commonData: { areaInput: '64,', email: 'a@' } } });
  assert.equal(assertStorageEnvelope(raw, 5), undefined);
  assert.equal(JSON.parse(raw).state.drafts.commonData.areaInput, '64,');
});
