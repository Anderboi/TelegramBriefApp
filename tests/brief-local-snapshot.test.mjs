import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLocalSnapshot } from '../lib/brief-file.ts';
import { emptyBriefData } from '../lib/brief-entry.ts';

test('full empty snapshot restores unchanged', () => {
  assert.deepEqual(validateLocalSnapshot(emptyBriefData()), emptyBriefData());
});
test('legacy partial state receives defaults, not values from the previous live state', () => {
  const state = { commonData: { area: 80 }, lastStep: 2 };
  assert.deepEqual(validateLocalSnapshot(state), { ...emptyBriefData(), ...state });
});
test('unfinished inputs survive local restoration without confirmation', () => {
  const state = { ...emptyBriefData(), drafts: { commonData: { areaInput: '64,', email: 'a@' }, residentsData: { adults: [{ heightInput: 'abc' }], children: [] } } };
  assert.deepEqual(validateLocalSnapshot(state), state);
});
test('invalid structural values are rejected before the form mounts', () => {
  for (const state of [null, [], {}, { drafts: null }, { residentsData: { adults: null, children: [] } }, { premisesData: { rooms: 'broken' } }, { editorDraft: { section: 'unknown', value: {} } }, { lastStep: 99 }]) {
    assert.throws(() => validateLocalSnapshot(state));
  }
});
test('unexpected persisted keys cannot replace Zustand actions', () => {
  assert.throws(() => validateLocalSnapshot({ ...emptyBriefData(), setDraft: 'invalid' }));
});
