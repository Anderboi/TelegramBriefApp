import test from 'node:test';
import assert from 'node:assert/strict';
import { lifestyleRecommendations } from '../lib/recommendations/lifestyle.ts';
import { getBriefRecommendations, resolveRecommendationIndex } from '../lib/recommendations/index.ts';
const base = { adults: [], children: [] };
const ids = (data, source) => lifestyleRecommendations(data, source).map(tip => tip.id);
test('no fabricated personal tips when no answers', () => {
  assert.deepEqual(ids(null), []);
  assert.deepEqual(ids(base), []);
});
test('all matching topics in deterministic order without duplicate IDs', () => {
  const input = { adults: [{height: 186}, {height: 168}], children: [{age: 2}, {age: 12}], habits: ['work','quiet','cooking','guests','reading','music','sport','work'], petStatus: 'yes', householdPending: true };
  const snapshot = structuredClone(input);
  const result = ids(input);
  assert.deepEqual(result, ['lifestyle.ergonomics','lifestyle.young-children','lifestyle.children-growth','lifestyle.change','lifestyle.focus','lifestyle.kitchen','lifestyle.rest','lifestyle.sport','lifestyle.pets']);
  assert.deepEqual(ids(input), result);
  assert.deepEqual(input, snapshot);
});
test('height difference produces a conversational ergonomic prompt, not a computed height', () => {
  const result = lifestyleRecommendations({...base, adults:[{height:185},{height:170}]});
  assert.equal(result[0].title, 'Удобно каждому');
  assert.match(result[0].explanation, /одного роста недостаточно/);
  assert.equal(lifestyleRecommendations({...base, adults:[{height:184},{height:170}]})[0].title, 'Поверхности под ваши привычки');
});
test('raw input wins, invalid text does not restore older height', () => {
  assert.deepEqual(ids({...base, adults:[{height:180,heightInput:'180,'},{height:170,heightInput:''}]}, 'draft'), []);
  assert.equal(ids({...base, adults:[{heightInput:'180,5'}]}, 'draft')[0], 'lifestyle.ergonomics');
});
test('infant age distinguished from old empty draft and absent age', () => {
  assert.ok(ids({...base,children:[{age:0}]}).includes('lifestyle.young-children'));
  assert.ok(!ids({...base,children:[{age:0}]},'draft').includes('lifestyle.young-children'));
  assert.ok(ids({...base,children:[{ageInput:'0'}]},'draft').includes('lifestyle.young-children'));
  assert.ok(!ids({...base,children:[{}]}).includes('lifestyle.young-children'));
});
test('explicit pet answer wins over legacy boolean', () => {
  assert.ok(ids({...base,hasPets:true}).includes('lifestyle.pets'));
  for(const petStatus of ['no','unknown']) assert.ok(!ids({...base,hasPets:true,petStatus}).includes('lifestyle.pets'));
});
test('combined tips replace overlapping single-activity advice', () => {
  const result = lifestyleRecommendations({...base,habits:['work','quiet','cooking','guests','reading','music']});
  assert.equal(result.length,3);
  assert.equal(result[0].title,'Работа без помех');
  assert.equal(result[1].title,'Готовить и общаться одновременно');
  assert.equal(result[2].title,'Свет, книги и музыка');
});
test('draft takes precedence, non-lifestyle sections keep existing fallback', () => {
  const state = {residentsData:{...base,habits:['work']},drafts:{residentsData:{...base,habits:[]}}};
  assert.deepEqual(getBriefRecommendations(state,2),[]);
  assert.deepEqual(getBriefRecommendations({...state,drafts:{}},1),[]);
  assert.equal(getBriefRecommendations({...state,drafts:{}},2)[0].id,'lifestyle.focus');
});
test('selection follows stable identity and falls back if advice disappears', () => {
  const tips=lifestyleRecommendations({...base,habits:['work','sport']});
  assert.equal(resolveRecommendationIndex(tips,'lifestyle.sport'),1);
  assert.equal(resolveRecommendationIndex(tips,'removed'),0);
  assert.equal(resolveRecommendationIndex([],null),-1);
});
test('accessibility prompt does not repeat private free text', () => {
  const privateText='PRIVATE-EXAMPLE';
  const result=lifestyleRecommendations({...base,healthIssues:privateText});
  assert.equal(result[0].id,'lifestyle.accessibility');
  assert.ok(!JSON.stringify(result).includes(privateText));
});
