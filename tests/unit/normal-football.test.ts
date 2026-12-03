import test from 'node:test';
import assert from 'node:assert/strict';
import { crossingBoard,solveCrossing,playersFor } from '../../lib/games/football-crossing';
import { matchLineups } from '../../lib/games/football-fixtures';
import { territoryScore } from '../../lib/games/football-play';
import { radarPlayersForScope } from '../../lib/games/quiz-football-scope';
import { random } from '../../lib/games/random';
import { normalCrossingBoard,verifyNormalFootball } from '../../lib/server/normal-football';
import type { NormalAction } from '../../lib/games/normal-rank';

const seed=0xE2A7771A;
const action=(kind:string,at:number,value?:NormalAction['value']):NormalAction=>({kind,at,value});
const verify=(id:string,actions:NormalAction[])=>verifyNormalFootball(id,seed,'en',actions);

test('ranked replay reconstructs the exact standard practice football grid across seeds',()=>{
  for(let i=0;i<1000;i++){
    const seed=Math.imul(i+1,1747633)>>>0;
    assert.deepEqual(normalCrossingBoard(seed),crossingBoard(seed,3));
  }
  assert.deepEqual(normalCrossingBoard(0),crossingBoard(0,3));
  assert.deepEqual(normalCrossingBoard(0xFFFFFFFF),crossingBoard(0xFFFFFFFF,3));
});

test('Crossclub awards only verified names; reveals, errors, and early finish match practice',()=>{
  const {cells}=crossingBoard(seed,3);
  const solution=solveCrossing(cells)!;
  const full=cells.map((_,i)=>action('guess',1500*i+50,solution[i].name));
  assert.deepEqual(verify('football-grid',[...full,action('finish',13000)]),{score:900,correct:9});
  assert.equal(verify('football-grid',full),null);
  const revealed=solveCrossing(cells)![0];
  const rest=solveCrossing(cells,{0:revealed})!;
  const partial=[action('reveal',150),action('guess',500,rest[1].name),action('finish',900)];
  assert.deepEqual(verify('football-grid',partial),{score:100,correct:1});
  assert.equal(verify('football-grid',[action('select',10,99),action('finish',100)]),null);
  assert.equal(verify('football-grid',Array.from({length:6},(_,i)=>action('guess',50*i,'Definitely Not A Player')).concat(action('finish',400))),null);
  assert.equal(verify('football-grid',[action('finish',20),action('guess',50,'Messi'),action('finish',80)]),null);
});

test('Eleven Reveal accepts the real fixture and score, but not changing fixture after a reveal',()=>{
  const fixture=0;
  const game='starting-eleven';
  const actions=[action('fixture',50,fixture),action('reveal',300),
    ...matchLineups[fixture].slots.slice(1).map(({name},i)=>action('guess',800+100*i,name)),
    action('finish',4000)];
  assert.deepEqual(verify(game,actions),{score:1000,correct:10});
  assert.deepEqual(verify(game,[action('fixture',50,fixture),action('guess',400,'valdes'),action('finish',410)]),{score:100,correct:1});
  assert.equal(verify(game,[action('reveal',300),action('fixture',600,1),action('finish',1000)]),null);
  assert.equal(verify(game,[action('finish',0,1234)]),null);
});

test('Touchline CPU takes original optimal turns, and a real finish is needed',()=>{
  const {cells}=crossingBoard(seed,3);
  type Player=ReturnType<typeof playersFor>[number];
  const fixed:Record<number,Player>={},tiles:Record<number,1|2>={};
  const trace:NormalAction[]=[];
  for(let i=0;i<5;i++){
    const selected=cells.findIndex((_,index)=>tiles[index]===undefined);
    const solution=solveCrossing(cells,fixed)!;
    trace.push(action('guess',i*1000+100,solution[selected].name));
    fixed[selected]=solution[selected];
    tiles[selected]=1;
    const remaining=cells.map((_,i)=>i).filter(i=>tiles[i]===undefined);
    if(remaining.length){
      const computerScore=(index:number)=>territoryScore(cells.map((_,i)=>i===index?2:tiles[i]),3,2);
      const cpu=remaining.reduce((best,candidate)=>computerScore(candidate)>computerScore(best)?candidate:best);
      fixed[cpu]=solution[cpu];tiles[cpu]=2;
    }
  }
  const score=territoryScore(cells.map((_,i)=>tiles[i]),3,1)*100;
  assert.deepEqual(verify('touchline-rivals',[...trace,action('finish',6000)]),{score,correct:5});
  assert.equal(verify('touchline-rivals',[trace[0],action('finish',500)]),null);
  assert.equal(verify('touchline-rivals',trace),null);
});

test('Touchline local clock is checked against active elapsed and optional rules',()=>{
  const {cells}=crossingBoard(seed,3);
  const solution=solveCrossing(cells)!;
  const setup=[action('opponent',5,true),action('clock',20,60),action('guess',20000,solution[0].name)];
  assert.equal(verify('touchline-rivals',[...setup,action('finish',79999)]),null);
  assert.deepEqual(verify('touchline-rivals',[...setup,action('finish',80000)]),{score:200,correct:1});
  assert.equal(verify('touchline-rivals',[...setup,action('clock',30000,120),action('finish',80000)]),null);
  assert.equal(verify('touchline-rivals',[action('clock',20,60),action('finish',80000)]),null);
});

test('Radar measures genuine unique guesses, tracks hints, and rejects incomplete or impossible finishes',()=>{
  const players=radarPlayersForScope('all');
  const target=players[Math.floor(random(seed)()*players.length)];
  const other=players.find(p=>p.name!==target.name)!;
  const attempts=[action('guess',60,other.name),action('guess',80,other.name),action('hint',100),action('guess',140,target.name)];
  assert.deepEqual(verify('player-radar',[...attempts,action('finish',200)]),{score:750,correct:1});
  assert.deepEqual(verify('player-radar',[action('give-up',100),action('finish',200)]),{score:0,correct:0});
  assert.equal(verify('player-radar',[action('guess',60,other.name),action('finish',200)]),null);
  assert.equal(verify('player-radar',[...attempts,action('hint',180),action('finish',200)]),null);
  assert.equal(verify('player-radar',[...attempts,action('finish',100)]),null);
});
