import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyNormalArcade } from '../../lib/server/normal-arcade';
import { reactionUpdate,type ReactionState } from '../../lib/server/normal-reaction';
import type { NormalAction } from '../../lib/games/normal-rank';

test('ordinary Snake verifies a real spark with the shared board rules',()=>{
  const moves:NormalAction[]=Array.from({length:10},(_,i)=>({kind:'tick',value:'right',at:(i+1)*182}));
  const result=verifyNormalArcade('snake',123,moves);
  assert.deepEqual(result,{score:100,correct:1});
  assert.equal(verifyNormalArcade('snake',123,moves.slice(0,8)),null);
  assert.equal(verifyNormalArcade('snake',123,moves.map(x=>({...x,at:x.at/2}))),null);
  assert.equal(verifyNormalArcade('snake',123,[...moves,{kind:'tick',value:'right',at:2010}]),null);
  assert.deepEqual(verifyNormalArcade('snake',123,[...moves.slice(0,3),{kind:'finish',at:551}]),{score:100,correct:1});
});
test('ordinary Falling Blocks validates actual piece moves and computes the resulting score',()=>{
  assert.deepEqual(verifyNormalArcade('falling-blocks',24,[{kind:'block',value:'drop',at:180},{kind:'finish',at:244}]),{score:10,correct:0});
  assert.equal(verifyNormalArcade('falling-blocks',24,[{kind:'block',value:'teleport',at:123},{kind:'finish',at:244}]),null);
});
test('Reflex Flash scores server clock trial times, not submitted milliseconds',()=>{
  const waiting=reactionUpdate(null,'reaction-arm',100000,1500)!;
  const early=reactionUpdate(waiting.state,'reaction-hit',101499,0)!;
  assert.equal(early.early,true);
  assert.equal(reactionUpdate(early.state,'reaction-hit',0,0),null);
  let state:ReactionState=early.state, final:number|undefined;
  for(const [index,ms] of [300,140,200].entries()){
    const now=110000+index*5000;
    const arm=reactionUpdate(state,'reaction-arm',now,2000)!;
    const hit=reactionUpdate(arm.state,'reaction-hit',now+2000+ms,0)!;
    state=hit.state;
    final=hit.median;
  }
  assert.equal(final,200);
  assert.equal(reactionUpdate(state,'reaction-arm',345678,2200),null);
});
