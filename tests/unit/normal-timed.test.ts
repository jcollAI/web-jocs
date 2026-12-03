import assert from 'node:assert/strict';
import test from 'node:test';
import {verifyNormalTimed} from '../../lib/server/normal-timed';
import type {NormalAction} from '../../lib/games/normal-rank';
import {random} from '../../lib/games/random';

const seed=0x5bddf3fe;
const start={kind:'timed-start',at:320};
const aim=(...actions:NormalAction[])=>verifyNormalTimed('aim-challenge',seed,'en',[start,...actions]);
const shot=(value:number,elapsed:number)=>({kind:'aim-hit',value,at:start.at+elapsed});
const aimEnd=(value:string,elapsed:number)=>({kind:'aim-end',value,at:start.at+elapsed});
const orb=(...actions:NormalAction[])=>verifyNormalTimed('endless-jump',seed,'en',[start,...actions]);
const tick=(kind:string,turn:number,delay=0)=>({kind,value:turn,at:start.at+turn*31+delay});

test('standard aim replays target RNG, awards hits, and subtracts misses',()=>{
  const rng=random(seed);
  const target=seed%20, next=(target+1+Math.floor(rng()*19))%20;
  assert.notEqual(target,next);
  assert.deepEqual(aim(shot(target,500),shot(target,850),shot(next,1100),aimEnd('manual',1500)),{score:175,correct:2});
  assert.deepEqual(aim(shot(target,13800),aimEnd('timeout',14050)),{score:100,correct:1});
});

test('standard aim rejects shot tampering, clock reversal, impossible bursts and play after time',()=>{
  const index=seed%20;
  assert.equal(aim(shot(index,480),shot(1,490),aimEnd('manual',550)),null);
  assert.equal(aim(shot(index,480),shot(1,450),aimEnd('manual',550)),null);
  assert.equal(aim(shot(20,800),aimEnd('manual',900)),null);
  assert.equal(aim(shot(index,800),aimEnd('timeout',13999)),null);
  assert.equal(aim(shot(index,14001),aimEnd('timeout',14300)),null);
  assert.equal(aim(aimEnd('manual',500),shot(index,800)),null);
  assert.equal(aim({kind:'aim-hit',value:[index,999],at:900},aimEnd('manual',950)),null);
});

test('standard Orb Hopper checks a successful jump and a subsequent missed landing',()=>{
  // At turn 7, the orb is at 45.15; 17 frames later it lands inside the first moving pad.
  // An immediate second jump from turn 24 misses the new pad for this deterministic seed.
  assert.deepEqual(orb(tick('orb-jump',7,8),tick('orb-end',24,12)),{score:120,correct:1});
  assert.deepEqual(orb(tick('orb-jump',7,8),tick('orb-jump',24,11),tick('orb-end',41,16)),{score:120,correct:1});
  assert.equal(orb(tick('orb-jump',7,8),tick('orb-jump',24,11),tick('orb-end',42,16)),null);
  assert.deepEqual(orb(tick('orb-jump',20,8),tick('orb-end',37,12)),{score:0,correct:0});
});

test('standard Orb Hopper rejects impossible physics, speed, and non-terminal logs',()=>{
  assert.equal(orb(tick('orb-jump',7),tick('orb-jump',10),tick('orb-end',24)),null);
  assert.equal(orb(tick('orb-jump',7),tick('orb-end',24,-200)),null);
  assert.equal(orb(tick('orb-jump',7),tick('orb-end',24,500)),null);
  assert.equal(orb(tick('orb-jump',7)),null);
  assert.equal(orb(tick('orb-end',24),tick('orb-end',25)),null);
});
