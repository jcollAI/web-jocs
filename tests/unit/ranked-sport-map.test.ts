import test from 'node:test';
import assert from 'node:assert/strict';
import { matchLineups } from '../../lib/games/football-fixtures';
import { solveCrossing } from '../../lib/games/football-crossing';
import { radarPlayers, radarTarget, territoryScore } from '../../lib/games/football-play';
import { practiceCountries } from '../../lib/games/geography';
import type { RankContext } from '../../lib/games/ranked-play';
import { sportMapEngines as engines } from '../../lib/server/ranked-play/sport-map';

const context:RankContext={locale:'en',seed:91219,started:0,last:0,now:1500};

test('lineup scores correct eligible starters exactly once and only exposes a name after play',()=>{
  const engine=engines['starting-eleven'];
  let state=engine.start(context);
  const match=matchLineups[state.fixture];
  assert.ok(engine.view(state,context).prompt.includes(match.team.en));
  assert.ok(!JSON.stringify(engine.view(state,context)).includes(match.slots[0].name));
  assert.equal(engine.step(state,'slot:99',context),null);
  assert.equal(engine.step(state,'points:9999',context),null);
  const first=engine.step(state,'guess:'+match.slots[0].name,context)!;
  state=first.state;
  const duplicate=engine.step(state,'guess:'+match.slots[0].name,context)!;
  assert.equal(Object.keys(duplicate.state.filled).length,1);
  assert.equal(duplicate.state.wrong,1);
  for (let i=1;i<match.slots.length;i++){
    const answer=engine.step(state,'guess:'+match.slots[i].name,context)!;
    state=answer.state;
    if(i===10)assert.deepEqual(answer.result,{score:1100,correct:11});
  }
});

test('crossing reconstructs the server board and rejects reused players while keeping a solvable grid',()=>{
  const engine=engines['football-grid'];
  let state=engine.start(context);
  const solution=solveCrossing(state.board.cells)!;
  assert.ok(!JSON.stringify(engine.view(state,context)).includes(solution[0].name));
  for (let i=0;i<state.board.cells.length;i++){
    const answer=engine.step(state,'guess:'+solution[i].name,context)!;
    state=answer.state;
    if(i===8)assert.deepEqual(answer.result,{score:900,correct:9});
  }
  assert.equal(new Set(Object.values(state.tiles).map((tile)=>tile.player?.name)).size,9);
  assert.equal(engine.step(state,'slot:0',context),null);
});

test('touchline ranks an actual match against CPU by server-computed territory points',()=>{
  const engine=engines['touchline-rivals'];
  let state=engine.start(context);
  assert.equal(engine.step(state,'end',context),null);
  let result;
  for(let i=0;i<5;i++){
    const used=Object.fromEntries(Object.entries(state.tiles).flatMap(([k,t])=>t.player?[[Number(k),t.player]]:[]));
    const solution=solveCrossing(state.board.cells,used)!;
    const move=engine.step(state,'guess:'+solution[state.selected].name,context)!;
    state=move.state;
    result=move.result;
    if(i===0)assert.equal(Object.values(state.tiles).filter((t)=>t.owner===2).length,1);
  }
  assert.equal(Object.keys(state.tiles).length,9);
  const observed=Object.values(state.tiles).map((t)=>t.player?.name);
  assert.equal(new Set(observed).size,observed.length);
  assert.deepEqual(result,{score:100*territoryScore(Array.from({length:9},(_,i)=>state.tiles[i].owner),3,1),correct:5});
  const blocked=engine.step(engine.start(context),'pass',context)!;
  assert.equal(blocked.state.tiles[0].owner,0);
});

test('Radar does not leak the target and scores attempts and optional hint server-side',()=>{
  const engine=engines['player-radar'];
  const state=engine.start(context);
  const target=radarTarget(context.seed);
  assert.ok(!JSON.stringify(engine.view(state,context)).includes(target.name));
  const other=radarPlayers.find(p=>p.name!==target.name)!;
  const first=engine.step(state,'guess:'+other.name,context)!.state;
  assert.equal(first.guessNames.length,1);
  assert.equal(engine.step(first,'guess:'+other.name,context)!.state.guessNames.length,1);
  assert.ok(JSON.stringify(engine.view(first,context)).includes(other.name));
  const withHint=engine.step(first,'hint',context)!.state;
  assert.deepEqual(engine.step(withHint,'guess:'+target.name,context)!.result,{score:750,correct:1});
  assert.equal(engine.step(withHint,'hint',context),null);
});

test('Atlas requires actual region markers and grades five rounds without appending candidate names',()=>{
  const engine=engines['map-finder'];
  let state=engine.start(context);
  assert.equal(engine.step(state,'region:99',context),null);
  for(let i=0;i<5;i++){
    const board=engine.view(state,context);
    assert.ok(board.map);
    assert.equal(board.map.candidates.length,4);
    assert.equal(new Set(board.map.candidates.map(c=>c.iso)).size,4);
    assert.deepEqual(board.map.candidates.map(c=>c.label),['A','B','C','D']);
    const target=practiceCountries.find(c=>'Find '+c.name.en===board.prompt)!;
    const correct=board.map.candidates.find(c=>c.iso===target.iso)!;
    const attempted=i===0?board.map.candidates.find(c=>c!==correct)!:correct;
    const next=engine.step(state,attempted.value,context)!;
    state=next.state;
    if(i===4)assert.deepEqual(next.result,{score:400,correct:4});
  }
});

test('all sampled ranked football boards are immediately solvable',()=>{
  const found=new Set<string>();
  for(let i=0;i<160;i++){
    const state=engines['football-grid'].start({...context,seed:Math.imul(i+1, 1500450271)});
    const key=[state.board.rows.slice().sort().join(','),state.board.cols.slice().sort().join(',')].sort().join('|');
    if(!found.has(key))assert.ok(solveCrossing(state.board.cells),key);
    found.add(key);
  }
  assert.equal(found.size,24);
});
