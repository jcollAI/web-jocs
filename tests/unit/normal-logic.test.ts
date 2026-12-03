import {test} from 'node:test';
import assert from 'node:assert/strict';
import type {NormalAction} from '../../lib/games/normal-rank';
import {adjacentTiles, makeSudoku, slidingStart} from '../../lib/games/puzzles';
import {random, shuffled} from '../../lib/games/random';
import {verifyNormalLogic} from '../../lib/server/normal-logic';

type Move=[kind:string,value?:NormalAction['value']];
const log=(...moves:Move[]):NormalAction[]=>moves.map(([kind,value],i)=>({kind,value,at:(i+1)*330}));
const verify=(game:string,seed:number,moves:readonly NormalAction[])=>verifyNormalLogic(game,seed,'en',moves);

test('ordinary Sudoku counts the initial blanks only after solving the exact seeded grid',()=>{
  const seed=42;
  const {puzzle,solution}=makeSudoku(seed,'standard');
  const blanks=puzzle.flatMap((n,i)=>n?[]:[i]);
  const fill=blanks.map((i):Move=>['digit',[i,solution[i]]]);
  assert.deepEqual(verify('sudoku',seed,log(...fill,['finish'])),{score:blanks.length*20});
  assert.equal(verify('sudoku',seed,log(...fill.slice(1),['finish'])),null);
  const given=puzzle.findIndex(value=>value!==0);
  assert.equal(verify('sudoku',seed,log(['digit',[given,solution[given]]],...fill,['finish'])),null);
  assert.equal(verify('sudoku',seed,log(...fill,['digit',[blanks[0],0]],['finish'])),null);
  const index=blanks[0], wrong=solution[index]===9?1:solution[index]+1;
  assert.deepEqual(verify('sudoku',seed,log(['digit',[index,wrong]],['digit',[index,0]],...fill,['finish'])),{score:blanks.length*20});
});

test('ordinary Merge recomputes chain points and accepts a played voluntary finish, not a forged score',()=>{
  const seed=42;
  // First three ordinary tiles are 2s: two 2s make a 4, then the third 2 is left on top.
  assert.deepEqual(verify('number-merge',seed,log(['drop',0],['drop',0],['drop',0],['finish'])),{score:4});
  assert.equal(verify('number-merge',seed,log(['drop',5],['finish'])),null);
  assert.equal(verify('number-merge',seed,log(['drop',0],['finish',9999])),null);
  assert.equal(verify('number-merge',seed,log(['finish'])),null);
  const rollback=log(['drop',0],['drop',0],['finish']);
  rollback[1].at=0;
  assert.equal(verify('number-merge',seed,rollback),null);
  assert.equal(verify('number-merge',seed,log(...Array.from({length:43},():Move=>['drop',0]),['finish'])),null);
  // A full column cannot take a different tile.
  assert.equal(verify('number-merge',7,log(...Array.from({length:42},():Move=>['drop',0]),['finish'])),null);
});

test('ordinary Memory requires all valid pairs and includes failed turns in the real practice score',()=>{
  const seed=42;
  const deck=shuffled(Array.from({length:12},(_,i)=>i%6),random(seed));
  const pairs=Array.from({length:6},(_,symbol)=>deck.flatMap((n,i)=>n===symbol?[i]:[]));
  const flips=pairs.flatMap(pair=>pair.map((i):Move=>['flip',i]));
  const [a,b]=[pairs[0][0],pairs[1][0]];
  assert.deepEqual(verify('memory-match',seed,log(...flips,['finish'])),{score:810});
  assert.deepEqual(verify('memory-match',seed,log(['flip',a],['flip',b],['hide'],...flips,['finish'])),{score:795});
  assert.equal(verify('memory-match',seed,log(['flip',a],['flip',b],...flips,['finish'])),null);
  assert.equal(verify('memory-match',seed,log(['hide'],...flips,['finish'])),null);
  assert.equal(verify('memory-match',seed,log(['flip',a],['flip',a],['finish'])),null);
  assert.equal(verify('memory-match',seed,log(...flips.slice(0,-2),['finish'])),null);
});

test('ordinary Sliding Puzzle rejects non-neighbours and unfinished boards, and scores the actual slides',()=>{
  const seed=42,size=3, blank=8;
  const rng=random(seed), path=[blank];
  let hole=blank,last=-1;
  for(let turn=0;turn<33;turn++){
    const choices=adjacentTiles(hole,size).filter(n=>n!==last);
    last=hole;hole=choices[Math.floor(rng()*choices.length)];path.push(hole);
  }
  const cells=slidingStart(size,seed), moves:Move[]=[];
  for(const next of path.slice(0,-1).reverse()){
    moves.push(['slide',next]); [cells[hole],cells[next]]=[cells[next],cells[hole]];hole=next;
    if(cells.every((n,i)=>n===i))break;
  }
  assert.deepEqual(verify('puzzle-master',seed,log(...moves,['finish'])),{score:1100-moves.length*10});
  assert.equal(verify('puzzle-master',seed,log(...moves.slice(0,-1),['finish'])),null);
  const start=slidingStart(size,seed).indexOf(blank);
  const impossible=Array.from({length:9},(_,i)=>i).find(i=>!adjacentTiles(start,size).includes(i));
  assert.equal(verify('puzzle-master',seed,log(['slide',impossible],...moves,['finish'])),null);
  assert.equal(verify('puzzle-master',seed,log(...moves)),null);
});
