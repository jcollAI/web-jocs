import { test } from 'node:test';
import assert from 'node:assert/strict';
import { practiceCountries } from '../../lib/games/geography';
import { geographyQuestions } from '../../lib/games/quiz-geography';
import { comparisons, facts, knowledge, questions, timelines, written } from '../../lib/games/questions';
import { earthBank, orbitBank } from '../../lib/games/quiz-science';
import { elementBank } from '../../lib/games/quiz-elements';
import { worldCupBank } from '../../lib/games/quiz-world-cup';
import { worldCupHistory } from '../../lib/games/quiz-world-cup-history';
import { random } from '../../lib/games/random';
import { comparisonInScope, countryInScope, countryNameInScope, questionInScope, quizScopeOptions,
  sequenceDifficultyForScope, timelineInScope, writtenInScope } from '../../lib/games/quiz-topic-scope';

const selected=(game:string)=>quizScopeOptions(game).filter(option=>option.id!=='all');

test('each typed question belongs to a matching subject or World Cup edition, never an unknown scope',()=>{
  const quizPools = {
    'true-or-false':facts, 'knowledge-battle':knowledge, 'orbit-logic':orbitBank,
    'deep-earth':earthBank, 'element-lab':elementBank, 'world-cup-vault':[...worldCupBank,...worldCupHistory],
  };
  for (const [game,pool] of Object.entries(quizPools)){
    const scopes=selected(game);
    assert.ok(scopes.length>1,game);
    assert.ok(scopes.every(s=>s.label.en&&s.label.es),game);
    for(const scope of scopes){
      const inScope=pool.filter(q=>questionInScope(game,q,scope.id));
      assert.ok(inScope.length>1&&inScope.length<pool.length,game+' '+scope.id+' '+inScope.length);
    }
    for(const q of pool){
      const count=scopes.filter(scope=>questionInScope(game,q,scope.id)).length;
      assert.equal(count,game==='world-cup-vault'?2:1,game+' '+q.id);
      assert.equal(questionInScope(game,q,'nonexistent-scope'),false);
      assert.equal(questionInScope(game,q,'all'),true);
    }
  }
  assert.deepEqual(quizScopeOptions('snake'),[]);
});

test('all geography countries belong to exactly one available region',()=>{
  const scopes=selected('flag-master');
  for(const c of practiceCountries){
    assert.equal(scopes.filter(x=>countryInScope(c.iso,x.id)).length,1,c.iso);
    assert.equal(scopes.filter(x=>countryNameInScope(c.name,x.id)).length,1,c.iso);
  }
  for(const game of ['flag-master','country-shape','capital-challenge'] as const){
    const pool=geographyQuestions(game,random(11),'standard');
    for(const scope of selected(game))assert.ok(pool.filter(q=>questionInScope(game,q,scope.id)).length>=2,game+' '+scope.id);
  }
});

test('population and general comparisons can be filtered without accepting a mixed-region pair',()=>{
  for(const game of ['population-battle','higher-or-lower']){
    const pairs=comparisons(game,random(23),2000);
    for(const scope of selected(game))assert.ok(pairs.some(pair=>comparisonInScope(game,pair,scope.id)),game+' '+scope.id);
    for(const pair of pairs)assert.ok(selected(game).filter(scope=>comparisonInScope(game,pair,scope.id)).length<=1);
  }
  const pairs=comparisons('population-battle',random(9),2000);
  assert.ok(pairs.some(pair=>!selected('population-battle').some(scope=>comparisonInScope('population-battle',pair,scope.id))));
});

test('movie eras, timeline subject rounds, and numerical patterns have actual playable pools',()=>{
  const movies=written('movie-detective',random(1),100);
  for(const scope of selected('movie-detective'))assert.ok(movies.filter(movie=>writtenInScope('movie-detective',movie,scope.id)).length>=3);
  assert.ok(movies.every(movie=>selected('movie-detective').filter(scope=>writtenInScope('movie-detective',movie,scope.id)).length===1));
  assert.ok(selected('timeline').every(scope=>timelines.filter(round=>timelineInScope(round,scope.id)).length===1));
  for(const scope of selected('number-sequence')){
    const difficulty=sequenceDifficultyForScope(scope.id);
    assert.ok(difficulty);
    const pool=questions('number-sequence',random(333),56,undefined,difficulty);
    assert.ok(pool.filter(q=>questionInScope('number-sequence',q,scope.id)).length>=7,scope.id);
  }
});
