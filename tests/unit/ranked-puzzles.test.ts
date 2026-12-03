import test from 'node:test';
import assert from 'node:assert/strict';
import { puzzleEngines } from '../../lib/server/ranked-play/puzzles';
import type { RankContext, RankResult } from '../../lib/games/ranked-play';

const context:RankContext={ locale:'en', now:0, started:0, last:0, seed:1941 };

test('Sudoku protects givens and solution, lets edits be cleared and only ranks a valid completed grid',()=>{
  const game=puzzleEngines.sudoku;
  let state=game.start(context);
  const given=state.puzzle.findIndex(value=>value!==0);
  assert.equal(game.metric,'time');
  assert.equal(game.view(state,context).grid?.columns,9);
  assert.equal(game.view(state,context).grid?.cells[state.selected].label,'');
  assert.equal(game.view(state,context).grid?.cells[given].value,undefined);
  assert.equal(game.step(state,'cell:'+given,context),null);
  assert.equal(game.step(state,'cell:81',context),null);
  assert.equal(game.step(state,'digit:10',context),null);

  const first=state.selected;
  const wrong=(state.solution[first]%9)+1;
  const attempt=game.step(state,'digit:'+wrong,context)!;
  assert.equal(attempt.state.entries[first],wrong);
  assert.equal(attempt.result,undefined);
  state=game.step(attempt.state,'digit:0',context)!.state;
  let result:RankResult|undefined;
  for (const [i,value] of state.solution.entries()){
    if(state.puzzle[i])continue;
    if(state.selected!==i)state=game.step(state,'cell:'+i,context)!.state;
    const update=game.step(state,'digit:'+value,context)!;
    state=update.state;
    result=update.result;
  }
  assert.deepEqual(result,{score:0});
  assert.equal(game.step(state,'digit:0',context),null);
});

test('Sumshift computes merges on the server and rejects invalid drops or pre-game finish',()=>{
  const game=puzzleEngines['number-merge'];
  const state=game.start(context);
  assert.equal(game.metric,'points');
  assert.equal(game.view(state,context).grid?.cells.length,25);
  assert.equal(game.step(state,'drop:5',context),null);
  assert.equal(game.step(state,'finish',context),null);
  assert.equal(game.step(state,'score:1000',context),null);
  const first=state.tiles[0];
  const controlled={...state,tiles:[first,first,...state.tiles.slice(2)]};
  const move1=game.step(controlled,'drop:0',context)!;
  const move2=game.step(move1.state,'drop:0',context)!;
  assert.deepEqual(move2.state.columns[0],[first*2]);
  assert.equal(move2.state.score,first*2);
  assert.deepEqual(game.step(move2.state,'finish',context)?.result,{score:first*2});
  const fullMismatch={...state,columns:[[8,8,8,8,8],...state.columns.slice(1)]};
  assert.equal(game.step(fullMismatch,'drop:0',context),null);
  const nearFinish={...state,turn:41};
  assert.deepEqual(game.step(nearFinish,'drop:0',context)?.result,{score:0});
});

test('Twin Sparks keeps face-down cards hidden, counts misses, and ranks completed boards by flips',()=>{
  const game=puzzleEngines['memory-match'];
  let state=game.start(context);
  assert.equal(game.metric,'moves');
  assert(game.view(state,context).grid?.cells.every(c=>c.label==='?'&&!c.aria?.includes(' · ')));
  assert.equal(game.step(state,'tile:12',context),null);
  assert.equal(game.step(state,'hide',context),null);
  const different=state.deck.findIndex(n=>n!==state.deck[0]);
  state=game.step(state,'tile:0',context)!.state;
  assert.equal(game.step(state,'tile:0',context),null);
  state=game.step(state,'tile:'+different,context)!.state;
  assert.equal(state.moves,1);
  assert.equal(game.step(state,'tile:11',context),null);
  state=game.step(state,'hide',context)!.state;
  assert(game.view(state,context).grid?.cells.every(c=>c.label==='?'));
  let result:RankResult|undefined;
  for(let n=0;n<6;n++){
    const pair=state.deck.map((item,i)=>item===n?i:-1).filter(i=>i>=0);
    state=game.step(state,'tile:'+pair[0],context)!.state;
    const move=game.step(state,'tile:'+pair[1],context)!;
    state=move.state;
    result=move.result;
  }
  assert.deepEqual(result,{score:0,moves:7});
  assert.equal(game.step(state,'tile:0',context),null);
});

test('Tile Drift moves only neighboring tiles, with no row wrapping, and ranks a solved picture',()=>{
  const game=puzzleEngines['puzzle-master'];
  const initial=game.start(context);
  assert.equal(game.metric,'moves');
  assert(!initial.cells.every((i,j)=>i===j));
  assert.equal(game.view(initial,context).grid?.cells.length,9);
  const nearFinish={ cells:[0,1,2,3,4,5,6,8,7],moves:18 };
  assert.equal(game.step(nearFinish,'tile:2',context),null);
  assert.equal(game.step(nearFinish,'tile:7',context),null);
  assert.equal(game.step(nearFinish,'tile:8.0',context),null);
  assert.equal(game.step({cells:[0,1,2,8,4,5,6,7,3],moves:0},'tile:2',context),null);
  const solved=game.step(nearFinish,'tile:8',context);
  assert.deepEqual(solved?.state.cells,[0,1,2,3,4,5,6,7,8]);
  assert.deepEqual(solved?.result,{score:0,moves:19});
});
