import assert from 'node:assert/strict';
import test from 'node:test';
import { games } from '../../lib/catalog';
import type { NormalAction } from '../../lib/games/normal-rank';
import { practiceCountries } from '../../lib/games/geography';
import { comparisons, questions, timelines, written } from '../../lib/games/questions';
import { modulo, random, shuffled } from '../../lib/games/random';
import { verifyNormalKnowledge } from '../../lib/server/normal-knowledge';

const seed = 1936519;
const act = (kind: string, value?: NormalAction['value']): NormalAction => ({ kind, value, at: 0 });

test('all ordinary multiple-choice games are scored against their seeded questions', () => {
  for (const {id} of games.filter(game => game.engine === 'quiz')) {
    const list = questions(id, random(seed), 5, undefined, 'standard', [], 'all');
    const actions = list.flatMap(({correct}) => [act('answer', correct), act('next')]);
    assert.deepEqual(verifyNormalKnowledge(id, seed, 'en', actions), { score: 500, correct: 5 }, id);
    assert.equal(verifyNormalKnowledge(id, seed, 'es', actions.slice(0, -1)), null, id);
    assert.equal(verifyNormalKnowledge(id, seed, 'es', [...actions, act('next')]), null, id);
  }
  const first = questions('knowledge-battle', random(seed), 5, undefined, 'standard')[0];
  const removed = first.choices.findIndex((_, i) => i !== first.correct);
  const last = questions('knowledge-battle', random(seed), 5, undefined, 'standard').slice(1);
  assert.equal(verifyNormalKnowledge('knowledge-battle', seed, 'en', [
    act('lifeline'), act('answer', removed), act('next'),
    ...last.flatMap(({correct}) => [act('answer', correct), act('next')]),
  ]), null);
  assert.deepEqual(verifyNormalKnowledge('knowledge-battle', seed, 'en', [
    act('lifeline'), act('answer', first.correct), act('next'),
    ...last.flatMap(({correct}) => [act('answer', correct), act('next')]),
  ]), { score: 500, correct: 5 });
});

test('written games honor hints, misses, three-attempt closure, and skips', () => {
  for (const {id} of games.filter(game => game.engine === 'written')) {
    const list = written(id, random(seed), 5, undefined, 'all');
    const actions = [
      act('hint'), act('answer', 'no such answer'), act('answer', list[0].answer.es), act('next'),
      act('reveal'), act('next'),
      act('answer', 'xyz1'), act('answer', 'xyz2'), act('answer', 'xyz3'), act('next'),
      ...list.slice(3).flatMap(({answer}) => [act('answer', answer.en), act('next')]),
    ];
    assert.deepEqual(verifyNormalKnowledge(id, seed, 'es', actions), { score: 265, correct: 3 }, id);
    assert.equal(verifyNormalKnowledge(id, seed, 'en', [act('next'), ...actions]), null, id);
  }
});

test('comparison games replay the seed and constrain football filters to pre-answer choices', () => {
  for (const {id} of games.filter(game => game.engine === 'compare')) {
    const football = id === 'football-higher-lower';
    const list = comparisons(id, random(seed), 7, football ? {stat:'assists', period:'2023/24'} : {stat:'all', period:'all'}, 'all');
    const inputs = list.flatMap(item => [act('compare', item.z > item.a), act('next')]);
    const filters = football ? [act('stat', 'assists'), act('period', '2023/24')] : [];
    assert.deepEqual(verifyNormalKnowledge(id, seed, 'en', [...filters, ...inputs]), { score: list.length * 100, correct: list.length }, id);
    assert.equal(verifyNormalKnowledge(id, seed, 'es', [...filters, inputs[0], act('period', '2023/24'), ...inputs.slice(1)]), null);
  }
});

test('timeline requires a complete permutation and scores its exact positions', () => {
  const list = shuffled(timelines[modulo(seed, timelines.length)], random(seed)).slice(0, 5);
  const order = [...list].sort((a,z) => a.year-z.year).map(item => list.indexOf(item));
  assert.deepEqual(verifyNormalKnowledge('timeline', seed, 'en', [act('order', order), act('next')]), { score: 500, correct: 5 });
  [order[0], order[1]] = [order[1], order[0]];
  assert.deepEqual(verifyNormalKnowledge('timeline', seed, 'es', [act('order', order), act('next')]), { score: 300, correct: 3 });
  assert.equal(verifyNormalKnowledge('timeline', seed, 'en', [act('order', [1,1,1,1,1]), act('next')]), null);
});

test('map verifies country choices from each round and disallows outside picks', () => {
  const rounds = shuffled(practiceCountries, random(seed)).slice(0, 5);
  const actions = rounds.flatMap(({iso}) => [act('answer', iso), act('next')]);
  assert.deepEqual(verifyNormalKnowledge('map-finder', seed, 'es', actions), { score: 500, correct: 5 });
  assert.equal(verifyNormalKnowledge('map-finder', seed, 'en', [act('answer', 'fake'), ...actions]), null);
});

test('unrelated games are not graded by the knowledge verifier', () => {
  assert.equal(verifyNormalKnowledge('snake', seed, 'en', []), null);
});
