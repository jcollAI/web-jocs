import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { categories, challenges, games } from '../../lib/catalog';
import { blockStart, moveBlock, snakeStart, snakeStep, type BlockState } from '../../lib/games/arcade';
import { clubs, footballers, type ClubId } from '../../lib/games/football';
import { countSudokuSolutions, dropTile, makeSudoku, makeWordSearch, slidingStart } from '../../lib/games/puzzles';
import { comparisons, questions, written } from '../../lib/games/questions';
import { dayNumber, nextReset, random, utcDate } from '../../lib/games/random';
import { answerWords, crosswords, dictionaries, forges, normalizeWord, wordFeedback, wordTrails } from '../../lib/games/word-data';
import { streaks, type Result } from '../../lib/storage';
import { locales } from '../../lib/i18n';

test('thirty distinct playable catalog entries have localized routes, instructions, and cover art',()=>{
  assert.equal(games.length,30);
  assert.equal(new Set(games.map((game)=>game.id)).size,30);
  for(const locale of locales){
    assert.equal(new Set(games.map((game)=>game.slug[locale])).size,30);
    for(const game of games){
      assert.ok(categories[game.category]);
      assert.ok(game.title[locale]&&game.description[locale]&&game.rules[locale]);
      assert.ok(existsSync('public/art/'+game.art+'.webp'));
    }
  }
  assert.equal(challenges.length,5);
  for(const challenge of challenges)assert.ok(games.some((game)=>game.id===challenge.gameId));
});
test('all quiz options and visual assets are present and valid',()=>{
  for(const game of games.filter((game)=>game.engine==='quiz')){
    for(let seed=0;seed<20;seed++){
      const list=questions(game.id,random(seed),7);
      assert.equal(list.length,7,game.id);
      assert.equal(new Set(list.map(({id})=>id)).size,list.length,game.id);
      for(const q of list){
        assert.ok(q.choices[q.correct]);
        if(q.visual)assert.ok(existsSync('public'+q.visual),q.visual);
        for(const locale of locales)assert.equal(new Set(q.choices.map((choice)=>choice[locale])).size,q.choices.length);
      }
    }
  }
});
test('UTC daily questions rotate deterministically without repeating the immediately prior set',()=>{
  const today=dayNumber('2026-11-29');
  const set=(day:number)=>questions('flag-master',random(day),5,day);
  assert.deepEqual(set(today),set(today));
  assert.deepEqual(set(today).filter((q)=>set(today-1).some(({id})=>q.id===id)),[]);
  assert.equal(utcDate(Date.parse('2026-11-29T23:59:59Z')),'2026-11-29');
  assert.equal(nextReset(Date.parse('2026-11-29T23:59:59Z')),Date.parse('2026-11-30T00:00:00Z'));
  assert.equal(written('football-journey',random(today),5,today).length,5);
});
test('comparison rounds exclude ties and include source provenance',()=>{
  for(const id of ['football-higher-lower','population-battle','higher-or-lower']){
    const list=comparisons(id,random(104),9);
    assert.equal(list.length,9);
    for(const question of list){assert.notEqual(question.a,question.z);assert.match(question.source,/^https:\/\//);}
  }
});
test('each 3×3 Football Grid can be solved without repeating a player',()=>{
  const rows:ClubId[]=['bar','rma','juv'];
  const cols:ClubId[]=['inter','mil','mun'];
  const cells=rows.flatMap((row)=>cols.map((col)=>[row,col] as const));
  function solve(index:number,used:Set<string>):boolean{
    if(index===cells.length)return true;
    const [row,col]=cells[index];
    const candidates=footballers.filter((player)=>player.clubs.includes(row)&&player.clubs.includes(col)&&!used.has(player.name));
    assert.ok(clubs[row]&&clubs[col]);
    return candidates.some((player)=>solve(index+1,new Set([...used,player.name])));
  }
  assert.equal(solve(0,new Set()),true);
});
test('the five-letter feedback consumes repeated characters once',()=>{
  assert.deepEqual(wordFeedback('apple','alley'),['right','near','absent','near','absent']);
  assert.deepEqual(wordFeedback('llama','llana'),['right','right','right','absent','right']);
  assert.equal(normalizeWord('ARAÑA','es'),'araña');
  assert.notEqual(normalizeWord('araña','es'),normalizeWord('arana','es'));
  for(const locale of locales)assert.ok(answerWords(locale,true).length>=25);
});
test('localized crosswords intersect and all letter-forge seeds admit the maximum target',()=>{
  for(const locale of locales){
    for(const {across,down} of crosswords[locale])assert.ok([...across].some((letter)=>down.includes(letter)));
    for(const letters of forges[locale]){
      assert.equal(new Set(letters).size,7);
      const candidates=[...dictionaries[locale]].filter((word)=>word.length>=4&&word.includes(letters[0].toLowerCase())&&
        [...word].every((letter)=>letters.toLowerCase().includes(letter)));
      assert.ok(candidates.length>=10,locale+' '+letters+' '+candidates.length);
    }
  }
});
test('word search places all intended words, including backwards or diagonally',()=>{
  for(const locale of locales)for(const words of wordTrails[locale])for(let seed=0;seed<10;seed++){
    const {tiles,positions}=makeWordSearch(words,9,seed);
    assert.equal(tiles.length,81);
    for(const word of words)assert.equal(positions[word].map((i)=>tiles[i]).join(''),word);
  }
});
test('every generated Sudoku in a 120-board sample has exactly one solution',()=>{
  for(const difficulty of ['easy','standard','hard'] as const)for(let seed=0;seed<40;seed++){
    const {puzzle,solution}=makeSudoku(seed,difficulty);
    assert.equal(puzzle.length,81);
    assert.equal(countSudokuSolutions(puzzle),1);
    assert.equal(countSudokuSolutions(solution),1);
    assert.ok(puzzle.every((value,i)=>value===0||value===solution[i]));
  }
});
test('merge chains and sliding puzzle shuffles obey their rules',()=>{
  assert.deepEqual(dropTile([8,4,2],2),{column:[16],points:28});
  assert.deepEqual(dropTile([8,4,2],4),{column:[8,4,2,4],points:0});
  for(const size of [3,4])for(let seed=0;seed<15;seed++){
    const grid=slidingStart(size,seed);
    const blank=grid.indexOf(grid.length-1);
    const numbered=grid.filter((value)=>value!==grid.length-1);
    const inversions=numbered.reduce((n,value,i)=>n+numbered.slice(i+1).filter((b)=>b<value).length,0);
    assert.equal(new Set(grid).size,size**2);
    assert.equal(size%2===1?inversions%2:(inversions+size-Math.floor(blank/size))%2,size%2===1?0:1);
  }
});
test('Snake ignores reverse input, grows on sparks and stops at a wall',()=>{
  const rng=random(40);
  let snake=snakeStep(snakeStart(),'left',rng);
  assert.deepEqual(snake.body[0],[6,7]);
  snake=snakeStep(snakeStep(snake,'right',rng),'right',rng);
  assert.equal(snake.score,100);
  assert.equal(snake.body.length,4);
  for(let step=0;step<15;step++)snake=snakeStep(snake,'up',rng);
  assert.equal(snake.ended,true);
});
test('falling-block hard drop clears a full row and scores once',()=>{
  const rng=random(5);
  const start=blockStart(rng);
  const state:BlockState={...start,piece:{x:0,y:0,shape:[[0,0],[1,0]],color:1}};
  state.board.at(-1)!.fill(2,2);
  const completed=moveBlock(state,'drop',rng);
  assert.equal(completed.lines,1);
  assert.equal(completed.score,110);
  assert.ok(completed.board.every((row)=>row.every((cell)=>cell===0)));
});
test('streaks are per UTC date and do not count multiple runs on the same date',()=>{
  const data=['2026-11-28','2026-11-28','2026-11-27','2026-11-26','2026-11-24'].map((day,i)=>({day,id:String(i)}) as Result);
  assert.deepEqual(streaks(data,'2026-11-29'),{best:3,current:3});
  assert.deepEqual(streaks(data,'2026-11-30'),{best:3,current:0});
});
