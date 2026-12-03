import { test } from 'node:test';
import assert from 'node:assert/strict';
import { games } from '../../lib/catalog';
import { questions, written, comparisons, timelines } from '../../lib/games/questions';
import { random } from '../../lib/games/random';
import { comparisonInScope, quizScopeOptions, questionInScope, timelineInScope, writtenInScope } from '../../lib/games/quiz-topic-scope';
import { footballersForScope, footballScopes, footballSubjectInScope } from '../../lib/games/quiz-football-scope';

test('every displayed knowledge-game filter has playable, strictly scoped questions',()=>{
  for(const game of games){
    for(const {id:scope} of quizScopeOptions(game.id).filter(o=>o.id!=='all')){
      if(game.engine==='quiz'){
        const round=questions(game.id,random(2302),7,undefined,'hard',[],scope);
        assert(round.length>0,game.id+'/'+scope);
        assert(round.every(q=>questionInScope(game.id,q,scope)),game.id+'/'+scope);
        assert.equal(new Set(round.map(q=>q.id)).size,round.length);
      }
      if(game.engine==='compare'){
        const round=comparisons(game.id,random(121),7,undefined,scope);
        assert(round.length>0,game.id+'/'+scope);
        assert(round.every(q=>comparisonInScope(game.id,q,scope)),game.id+'/'+scope);
      }
      if(game.engine==='written'){
        const round=written(game.id,random(123),7,undefined,scope);
        assert(round.length>0,game.id+'/'+scope);
        assert(round.every(q=>writtenInScope(game.id,q,scope)),game.id+'/'+scope);
      }
      if(game.engine==='order')assert(timelines.some(round=>timelineInScope(round,scope)),scope);
    }
  }
});

test('club-quiz practice scopes constrain players, both comparison entries, and support real outside-top-five careers',()=>{
  for(const scope of footballScopes){
    const available=new Set(footballersForScope(scope).map(player=>player.name));
    for(const id of ['football-journey','guess-the-player']){
      const round=written(id,random(15),7,undefined,scope);
      assert(round.length>=3,scope);
      assert(round.every(q=>available.has(q.answer.en)));
    }
    const pairs=comparisons('football-higher-lower',random(9),10,undefined,scope);
    assert(pairs.length>0,scope);
    if(scope!=='all')assert(pairs.every(pair=>footballSubjectInScope(pair.left.en,scope)&&footballSubjectInScope(pair.right.en,scope)),scope);
  }
  assert(footballersForScope('all').length>footballersForScope('top-five').length);
});

test('practice filters do not affect fixed daily sets',()=>{
  for(const [game,scope] of [['flag-master','europe'],['number-sequence','arithmetic'],['world-cup-vault','recent']] as const){
    const a=questions(game,random(15),5,20400,'standard',[]), b=questions(game,random(15),5,20400,'standard',[],scope);
    assert.deepEqual(b,a,game);
  }
  assert.deepEqual(written('football-journey',random(1),5,20400,'spain'),written('football-journey',random(1),5,20400));
});
