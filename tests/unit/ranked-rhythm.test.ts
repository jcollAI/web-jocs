import assert from 'node:assert/strict';
import test from 'node:test';
import {orbFlightMs,orbBottomAt,orbPositionAt,orbTargetAt} from '../../lib/games/ranked-orb-motion';
import {rhythmEngines} from '../../lib/server/ranked-play/rhythm';
import type {RankContext} from '../../lib/games/ranked-play';

const seed=0x4561cde0;
const ctx=(now:number,locale:'en'|'es'='en'):RankContext=>({locale,now,started:0,last:0,seed});

test('ranked reaction hides its signal and scores the server median, not a browser time',()=>{
  const r=rhythmEngines['reaction-test'];
  let s=r.start(ctx(0));
  const pending=r.view(s,ctx(0));
  assert.equal(pending.auto?.delayMs,220);
  assert(!JSON.stringify(pending).includes(String(s.availableAt)));
  assert.equal(r.step(s,'finish:1',ctx(0)),null);
  assert.equal(r.step(s,'signal',ctx(s.availableAt-1))?.state.phase,'waiting');
  for(const ms of [386,252,304]){
    const show=s.availableAt+5;
    s=r.step(s,'signal',ctx(show))!.state;
    assert.equal(r.view(s,ctx(show,'es')).buttons?.[0].label,'¡YA!');
    const hit=r.step(s,'react',ctx(show+ms))!;
    if(ms===304){
      assert.deepEqual(hit.result,{score:304});
      assert.equal(r.step(hit.state,'react',ctx(show+ms+250)),null);
    }else{
      assert.equal(hit.state.phase,'recorded');
      s=r.step(hit.state,'next',ctx(show+ms+25))!.state;
    }
  }
});

test('early, impossible and expired reaction attempts each carry a measured penalty',()=>{
  const r=rhythmEngines['reaction-test'];
  let s=r.start(ctx(0));
  s=r.step(s,'react',ctx(15))!.state;
  assert.equal(s.phase,'early');
  s=r.step(s,'next',ctx(170))!.state;
  let shown=s.availableAt;
  s=r.step(s,'signal',ctx(shown))!.state;
  assert.equal(r.step(s,'expire',ctx(shown+1))?.state.phase,'ready');
  s=r.step(s,'react',ctx(shown+50))!.state;
  assert.equal(s.phase,'early');
  s=r.step(s,'next',ctx(shown+110))!.state;
  shown=s.availableAt;
  s=r.step(s,'signal',ctx(shown))!.state;
  const end=r.step(s,'expire',ctx(shown+2500))!;
  assert.deepEqual(end.state.times,[2500,2500,2500]);
  assert.deepEqual(end.result,{score:2500});
});

test('ranked aim checks actual cell, target, shot interval and server deadline',()=>{
  const a=rhythmEngines['aim-challenge'];
  let s=a.start(ctx(1_000));
  assert.equal(a.view(s,ctx(1000)).grid?.cells.length,20);
  assert.equal(a.step(s,'hit:20',ctx(1200)),null);
  assert.equal(a.step(s,'hit:'+s.target,ctx(1001)),null);
  const first=s.target;
  s=a.step(s,'hit:'+first,ctx(1_200))!.state;
  assert.equal(s.hits,1);
  assert.notEqual(s.target,first);
  s=a.step(s,'hit:'+first,ctx(1_400))!.state;
  assert.equal(s.misses,1);
  s=a.step(s,'hit:'+s.target,ctx(1_600))!.state;
  assert.equal(s.hits,2);
  assert.equal(a.step(s,'expire',ctx(13_999))?.result,undefined);
  const end=a.step(s,'hit:'+s.target,ctx(s.endsAt))!;
  assert.deepEqual(end.result,{score:175,correct:2});
  assert.equal(a.step(end.state,'expire',ctx(s.endsAt+1)),null);
});

test('ranked orb faithfully reproduces Standard practice bounce and platform motion',()=>{
  let position=35,velocity=1;
  for(let turn=0;turn<400;turn++){
    if(turn){
      position+=velocity*1.45;
      if(position>94||position<6)velocity*=-1;
      position=Math.min(94,Math.max(6,position));
    }
    assert(Math.abs(orbPositionAt(31*turn)-position)<1e-8);
    assert.equal(orbTargetAt(64,31*turn),64+Math.sin(turn/35)*9);
  }
  assert.equal(orbBottomAt(),26);
  assert.equal(orbBottomAt(orbFlightMs/2),84);
  assert(Math.abs(orbBottomAt(1000)-26)<1e-8);
});

test('ranked orb awards only a validated landing and cannot change flight or award future score early',()=>{
  const o=rhythmEngines['endless-jump'];
  let s=o.start(ctx(0));
  assert.equal(o.step(s,'land',ctx(400)),null);
  assert.equal(o.step(s,'jump',ctx(1)),null);
  const initial=s.platform;
  const good=Array.from({length:400},(_,i)=>(i+5)*31).find(ms=>
    Math.abs(orbPositionAt(ms+orbFlightMs)-orbTargetAt(initial,ms+orbFlightMs))<=14)!;
  s=o.step(s,'jump',ctx(good))!.state;
  assert.equal(o.view(s,ctx(good+10)).motion?.flightElapsedMs,10);
  assert.equal(o.step(s,'jump',ctx(good+100)),null);
  assert.equal(o.step(s,'end',ctx(good+100)),null);
  assert.equal(o.step(s,'land',ctx(good+100))?.state.jumps,0);
  s=o.step(s,'land',ctx(good+orbFlightMs+300))!.state;
  assert.equal(s.jumps,1);
  const bad=Array.from({length:400},(_,i)=>good+orbFlightMs+500+i*31).find(ms=>
    Math.abs(orbPositionAt(ms+orbFlightMs)-orbTargetAt(s.platform,ms+orbFlightMs))>14)!;
  s=o.step(s,'jump',ctx(bad))!.state;
  assert.deepEqual(o.step(s,'land',ctx(bad+orbFlightMs))?.result,{score:120,correct:1});
});
