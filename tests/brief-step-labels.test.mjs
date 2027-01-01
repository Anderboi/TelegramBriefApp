import test from 'node:test';
import assert from 'node:assert/strict';
import { BRIEF_STEP_LABELS, briefStepTitle, briefSubmitLabel, welcomeRequestedStep, welcomeActionLabel } from '../lib/brief-step-labels.ts';

test('all eight steps have stable distinct labels and summary is separate', () => {
  assert.equal(BRIEF_STEP_LABELS.length, 8);
  assert.equal(new Set(BRIEF_STEP_LABELS).size, 8);
  for (let i = 1; i <= 8; i++) assert.equal(briefStepTitle(i), BRIEF_STEP_LABELS[i - 1]);
  assert.equal(briefStepTitle(9), 'Проверка ТЗ');
});
test('invalid step numbers have no label', () => {
  for (const step of [0, -1, 10, 2.5, NaN, Infinity]) assert.equal(briefStepTitle(step), undefined);
});
test('ordinary steps preserve forward action', () => {
  for (let i = 1; i < 8; i++) assert.equal(briefSubmitLabel(i, false, i), 'Далее');
});
test('final section offers review only when earlier sections are confirmed', () => {
  assert.equal(briefSubmitLabel(8, false, 8), 'Проверить ТЗ');
  assert.equal(briefSubmitLabel(8, false, 9), 'Проверить ТЗ');
  assert.equal(briefSubmitLabel(8, false, 4), 'Далее');
});
test('review edit has a save action rather than a forward action', () => {
  for (let i = 1; i <= 8; i++) assert.equal(briefSubmitLabel(i, true, i), 'Сохранить');
});
test('ready document opens review regardless of the last viewed section', () => {
  assert.equal(welcomeRequestedStep(true, true, 2), 9);
  assert.equal(welcomeRequestedStep(true, true, null), 9);
  assert.equal(welcomeActionLabel(true, true), 'Открыть готовое ТЗ');
});
test('unfinished document keeps its last requested step for existing guards', () => {
  assert.equal(welcomeRequestedStep(false, true, 4), 4);
  assert.equal(welcomeRequestedStep(false, true, null), null);
  assert.equal(welcomeActionLabel(false, true), 'Продолжить заполнение');
});
test('new brief does not resume a stale last step', () => {
  assert.equal(welcomeRequestedStep(false, false, 7), null);
  assert.equal(welcomeActionLabel(false, false), 'Начать заполнение');
});
