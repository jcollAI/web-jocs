import {test} from 'node:test';
import assert from 'node:assert/strict';
import {arcadeBoardEngines as engines} from '../../lib/server/ranked-play/arcade-board';
import {blockHeight,blockWidth,snakeSize,type Vector} from '../../lib/games/arcade';
import type {RankContext} from '../../lib/games/ranked-play';

const ctx=(now:number,overrides:Partial<RankContext>={}):RankContext=>({
  locale:'en',now,started:0,last:0,seed:21818,...overrides,
});

test('ranked Snake advances using server time and derives points from collecting an actual spark',()=>{
  const snake=engines.snake;
  const initial=snake.start(ctx(0));
  const view=snake.view(initial,ctx(0));
  assert.equal(view.grid?.cells.length,snakeSize**2);
  assert.equal(view.grid?.cells.filter(x=>x.label==='✦').length,1);
  assert.equal(view.auto?.delayMs,700);
  assert.equal(snake.step(initial,'end',ctx(0)),null);
  assert.equal(snake.step(initial,'score:999999',ctx(0)),null);
  assert.deepEqual(snake.step(initial,'tick',ctx(699))?.state,initial);
  const gathered=snake.step(initial,'tick',ctx(2100));
  assert.equal(gathered?.state.game.score,100);
  assert.equal(gathered?.state.sparks,1);
  assert.equal(gathered?.state.steps,3);
  assert.deepEqual(snake.step(gathered.state,'end',ctx(2110))?.result,{score:100,correct:1});
  assert.equal(snake.view(initial,ctx(0,{locale:'es'})).prompt,'Atrapa chispas');
});

test('ranked Snake cannot reverse, stop gravity by withholding requests, or pre-send a movement',()=>{
  const snake=engines.snake;
  const initial=snake.start(ctx(0));
  const blocked=snake.step(initial,'left',ctx(100));
  assert.deepEqual(blocked?.state,initial);
  const up=snake.step(initial,'up',ctx(100));
  assert.equal(up?.state.game.direction,'right');
  assert.equal(up?.state.queued,'up');
  assert.equal(snake.step(up.state,'down',ctx(140))?.state.queued,'up');
  assert.deepEqual(snake.step(up.state,'tick',ctx(700))?.state.game.body[0],[5,6]);
  const crash=snake.step(up.state,'tick',ctx(9000));
  assert.equal(crash?.state.game.ended,true);
  assert.deepEqual(crash?.result,{score:0,correct:0});
  assert.equal(snake.step(crash.state,'tick',ctx(9001)),null);
});

test('ranked Falling Blocks renders the real board and enforces gravity, commands and rate limits',()=>{
  const blocks=engines['falling-blocks'];
  const initial=blocks.start(ctx(0));
  const view=blocks.view(initial,ctx(0));
  assert.equal(view.grid?.columns,blockWidth);
  assert.equal(view.grid?.cells.length,blockHeight*blockWidth);
  assert.equal(view.grid?.cells.filter(x=>x.label==='▪').length,initial.game.piece.shape.length);
  assert.equal(blocks.step(initial,'end',ctx(0)),null);
  assert.equal(blocks.step(initial,'score:10000',ctx(0)),null);
  assert.deepEqual(blocks.step(initial,'tick',ctx(800))?.state,initial);
  const fallen=blocks.step(initial,'tick',ctx(805));
  assert.equal(fallen?.state.game.piece.y,1);
  const left=blocks.step(initial,'left',ctx(100));
  assert.equal(left?.state.game.piece.x,2);
  assert.equal(left.state.nextTick,805);
  assert.equal(blocks.step(left.state,'left',ctx(110))?.state.game.piece.x,2);
  assert.equal(blocks.step(left.state,'tick',ctx(2450))?.state.game.piece.y,3);
});

test('ranked Falling Blocks removes complete rows, and moving cannot reroll the next piece',()=>{
  const blocks=engines['falling-blocks'];
  const initial=blocks.start(ctx(0));
  const fixture={...initial,game:{...initial.game,board:initial.game.board.map((row,i)=>
    i===blockHeight-1?[1,1,1,1,1,1,0,0]:row),piece:{x:6,y:0,shape:[[0,0],[1,0]] as Vector[],color:1}}};
  const drop=blocks.step(fixture,'drop',ctx(100));
  assert.equal(drop?.state.game.score,110);
  assert.equal(drop?.state.game.lines,1);
  assert(drop.state.game.board.every(row=>row.every(cell=>cell===0)));
  const normalDrop=blocks.step(initial,'drop',ctx(80));
  const moved=blocks.step(initial,'left',ctx(80));
  const movedDrop=blocks.step(moved!.state,'drop',ctx(150));
  assert.deepEqual(normalDrop?.state.game.piece.shape,movedDrop?.state.game.piece.shape);
  assert.deepEqual(blocks.step(drop.state,'end',ctx(150))?.result,{score:110,correct:1});
});
