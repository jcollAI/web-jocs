import assert from 'node:assert/strict';
import test from 'node:test';
import { wordEngines } from '../../lib/server/ranked-play/words';
import type { RankContext } from '../../lib/games/ranked-play';
import { makeWordSearch } from '../../lib/games/puzzles';

const ctx=(overrides:Partial<RankContext>={}):RankContext=>
  ({locale:'en',started:1000,now:2000,last:1400,seed:0,...overrides});

test('ranked five-letter guesses hide the answer until a round ends and score only dictionary guesses',()=>{
  const game=wordEngines['daily-word'];
  const context=ctx();
  const start=game.start(context);
  const view=game.view(start,context);
  assert.equal(view.grid?.cells.length,30);
  assert.equal(view.grid?.cells.filter(cell=>!!cell.label).length,0);
  assert.equal(Object.hasOwn(view,'answer'),false);
  assert.equal(game.step(start,'guess:00000',context),null);
  assert.equal(game.step(start,'guess:zzzzz',context),null);
  assert.equal(game.step(start,'score:999999',context),null);
  const miss=game.step(start,'guess:OTTER',context)!;
  assert.equal(miss.result,undefined);
  assert.equal(game.view(miss.state,context).grid?.cells[0].tone,'accent');
  const win=game.step(miss.state,'guess:HORSE',context)!;
  assert.deepEqual(win.result,{score:500,correct:1,moves:2});
  assert.equal(game.step(win.state,'guess:HORSE',context),null);
});

test('ranked hangman counts unique valid letters, normalizes accents, and ends without awarding a forged score',()=>{
  const game=wordEngines.hangman;
  const context=ctx({locale:'es',seed:2});
  let state=game.start(context);
  assert.deepEqual(game.view(state,context).grid?.cells.map(cell=>cell.label),['_','_','_','_','_']);
  assert.ok(game.view(state,context).buttons?.find(button=>button.label==='Ñ'));
  assert.equal(game.step(state,'letter:XX',context),null);
  assert.equal(game.step(state,'finish',context),null);
  const miss=game.step(state,'letter:X',context)!;
  assert.equal(game.step(miss.state,'letter:x',context),null);
  state=miss.state;
  let final=null;
  for(const letter of 'RATÓN'){
    final=game.step(state,'letter:'+letter,context)!;
    state=final.state;
  }
  assert.deepEqual(final?.result,{score:500,correct:1,moves:6});
  assert.deepEqual(game.view(state,context).grid?.cells.map(cell=>cell.label),[...'RATÓN']);
});

test('ranked word search validates adjacent straight endpoints on its generated grid and rejects double credit',()=>{
  const game=wordEngines['word-search'];
  const context=ctx();
  let state=game.start(context);
  const view=game.view(state,context);
  assert.equal(view.grid?.columns,9);
  assert.equal(view.grid?.cells.length,81);
  assert.equal(view.buttons?.[0].disabled,true);
  assert.equal(Object.hasOwn(view,'positions'),false);
  assert.equal(game.step(state,'pick:82',context),null);
  assert.equal(game.step(state,'finish',context),null);
  const path=makeWordSearch(state.words,9,context.seed).positions.MARS;
  const place=(index:number)=>{state=game.step(state,'pick:'+index,context)!.state;};
  place(path.at(-1)!); place(path[0]);
  assert.equal(game.view(state,context).grid?.cells[path[0]].tone,'good');
  place(path[0]); place(path.at(-1)!);
  assert.deepEqual(Object.keys(state.found),['MARS']);
  const done=game.step(state,'finish',context)!;
  assert.deepEqual(done.result,{score:100,correct:1,moves:2});
  assert.equal(game.step(done.state,'finish',context),null);
});

test('ranked crossword preserves the shared letter, hides unfilled answers, and scores only a complete solution',()=>{
  const game=wordEngines['crossword-challenge'];
  for(const locale of ['en','es'] as const)for(let seed=0;seed<4;seed++){
    const context=ctx({locale,seed});
    let state=game.start(context);
    const view=game.view(state,context);
    assert.ok(view.grid);
    assert.equal(view.grid.cells.filter(cell=>cell.label==='·').length,state.acrossIndices.length+state.downIndices.length-1);
    assert.equal(view.grid.cells.some(cell=>/^\p{L}$/u.test(cell.label)),false);
    assert.equal(game.step(state,'check',context),null);
    assert.equal(game.step(state,'fill:X',context),null);
    const shared=state.acrossIndices.find(i=>state.downIndices.includes(i))!;
    const place=(value:string)=>{state=game.step(state,value,context)!.state;};
    place('fill:'+state.acrossIndices.map(i=>state.expected[i]).join(''));
    place('down');
    place('fill:'+state.downIndices.map(i=>i===shared?'Z':state.expected[i]).join(''));
    const bad=game.step(state,'check',context)!;
    assert.equal(bad.result,undefined);
    place('select:'+shared);
    place('fill:'+state.expected[shared]);
    const good=game.step(state,'check',context)!;
    assert.deepEqual(good.result,{score:0,correct:2,moves:3});
    assert.equal(game.step(good.state,'check',context),null);
  }
});

test('ranked seven letters awards its exact length and pangram bonus only once',()=>{
  const game=wordEngines['seven-letters'];
  const context=ctx({seed:1});
  const state=game.start(context);
  assert.equal(state.letters,'CAMPERS');
  assert.equal(game.step(state,'word:mares',context),null);
  assert.equal(game.step(state,'word:cast',context),null);
  assert.equal(game.step(state,'word:cccc',context),null);
  assert.equal(game.step(state,'finish',context),null);
  const found=game.step(state,'word:CAMPERS',context)!;
  assert.equal(game.step(found.state,'word:campers',context),null);
  const done=game.step(found.state,'finish',context)!;
  assert.deepEqual(done.result,{score:120,correct:1,moves:1});
  assert.equal(game.step(done.state,'word:camp',context),null);
});

test('word engines continue across JSON persistence and refuse invalid completion',()=>{
  const context=ctx();
  const wordFive=wordEngines['daily-word'];
  let five=wordFive.start(context);
  const guesses=['OTTER','OTHER','ODDLY','MOUSE','GOOSE','SHARK'];
  guesses.forEach((guess,i)=>{
    const next=wordFive.step(JSON.parse(JSON.stringify(five)),'guess:'+guess,context)!;
    five=next.state;
    assert.deepEqual(next.result,i===guesses.length-1?{score:0,correct:0,moves:6}:undefined);
  });
  const letters=wordEngines.hangman;
  let man=letters.start(context);
  const misses=[...'ABCDGI'];
  misses.forEach((guess,i)=>{
    const next=letters.step(JSON.parse(JSON.stringify(man)),'letter:'+guess,context)!;
    man=next.state;
    assert.deepEqual(next.result,i===misses.length-1?{score:0,correct:0,moves:6}:undefined);
  });
  const hunt=wordEngines['word-search'];
  const original=hunt.start(context);
  const positions=makeWordSearch(original.words,9,context.seed).positions.MARS;
  const selected=hunt.step(original,'pick:'+positions[0],context)!.state;
  const found=hunt.step(JSON.parse(JSON.stringify(selected)),'pick:'+positions.at(-1),context)!.state;
  assert.deepEqual(hunt.step(JSON.parse(JSON.stringify(found)),'finish',context)!.result,{score:100,correct:1,moves:1});
});
