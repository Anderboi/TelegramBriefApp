import test from 'node:test';
import assert from 'node:assert/strict';
import { engineeringGroups, engineeringNeedKeys, engineeringNeedsSummary, toggleEngineeringNeed } from '../lib/engineering-options.ts';
import { engineeringExplanations } from '../lib/engineering-explanations.ts';

test('every engineering option has its own explanation, with no stale keys', () => {
  assert.equal(engineeringNeedKeys.length, 32);
  assert.deepEqual(Object.keys(engineeringExplanations).sort(), [...engineeringNeedKeys].sort());
  assert.equal(new Set(Object.values(engineeringExplanations)).size, 32);
  for (const group of engineeringGroups) for (const item of group.items) {
    assert.ok(engineeringExplanations[item.id].length > item.label.length);
    assert.ok(engineeringExplanations[item.id].length < 260);
  }
});
test('reading explanations does not affect saved choices or PDF summary', () => {
  const needs = Object.freeze({selected:Object.freeze(['freshAir','roomTemperature']), notes:'Уточнить'});
  const before = engineeringNeedsSummary(needs);
  for (const key of engineeringNeedKeys) assert.ok(engineeringExplanations[key]);
  assert.deepEqual(engineeringNeedsSummary(needs), before);
  assert.deepEqual(toggleEngineeringNeed(needs,'freshAir').selected, ['roomTemperature']);
  assert.deepEqual(needs.selected,['freshAir','roomTemperature']);
  assert.ok(!JSON.stringify(before).includes(engineeringExplanations.freshAir));
});
