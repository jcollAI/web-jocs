import { crossingBoard, solveCrossing } from '../../lib/games/football-crossing';
import { matchLineups, matchSolution } from '../../lib/games/football-fixtures';
import { radarDistance, radarGuess, radarTarget, territoryScore } from '../../lib/games/football-play';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { categories, challenges, gameCover, games } from '../../lib/catalog';
import { blockStart, moveBlock, snakeStart, snakeStep, type BlockState } from '../../lib/games/arcade';
import { clubs, footballers, practiceFootballers, type ClubId } from '../../lib/games/football';
import { countSudokuSolutions, dropTile, makeSudoku, makeWordSearch, slidingStart } from '../../lib/games/puzzles';
import { comparisons, questions, written } from '../../lib/games/questions';
import { dayNumber, nextReset, random, utcDate } from '../../lib/games/random';
import { answerWords, crosswords, dictionaries, forges, normalizeWord, wordFeedback, wordTrails } from '../../lib/games/word-data';
import { streaks, type Result } from '../../lib/storage';
import { locales } from '../../lib/i18n';
import { roundsByDifficulty } from '../../components/games/types';

test('36 distinct playable catalog entries have localized routes, instructions, and cover art',()=>{
  assert.equal(games.length,36);
  assert.equal(new Set(games.map((game)=>game.id)).size,games.length);
  for(const locale of locales){
    assert.equal(new Set(games.map((game)=>game.slug[locale])).size,games.length);
    for(const game of games){
      assert.ok(categories[game.category]);
      assert.ok(game.title[locale]&&game.description[locale]&&game.rules[locale]);
      assert.ok(existsSync('public/art/'+game.art+'.webp'));
    }
  }
  assert.equal(challenges.length,5);
  for(const challenge of challenges)assert.ok(games.some((game)=>game.id===challenge.gameId));
});
test('quiz rounds have localized unique choices, explanations and assets in every difficulty',()=>{
  for(const game of games.filter((game)=>game.engine==='quiz')){
    for(const difficulty of ['easy','standard','hard'] as const){
      const rounds=roundsByDifficulty[difficulty];
      for(let seed=0;seed<20;seed++){
        const list=questions(game.id,random(seed),rounds,undefined,difficulty);
        assert.equal(list.length,rounds,game.id);
        assert.equal(new Set(list.map(({id})=>id)).size,list.length,game.id);
        for(const q of list){
          assert.equal(q.choices.length,game.id==='true-or-false'?2:4,q.id);
          assert.ok(q.choices[q.correct],q.id);
          if(q.visual)assert.ok(existsSync('public'+q.visual),q.visual);
          if(game.id!=='number-sequence')assert.match(q.source,/^https:\/\//,q.id);
          for(const locale of locales){
            assert.ok(q.prompt[locale]&&q.explanation[locale],q.id);
            assert.equal(new Set(q.choices.map((choice)=>choice[locale])).size,q.choices.length,q.id);
          }
        }
      }
    }
  }
});

test('two consecutive practice rounds avoid the same questions in every quiz and difficulty',()=>{
  for(const game of games.filter((entry)=>entry.engine==='quiz')){
    for(const difficulty of ['easy','standard','hard'] as const){
      const size=roundsByDifficulty[difficulty];
      const first=questions(game.id,random(112),size,undefined,difficulty);
      const next=questions(game.id,random(112),size,undefined,difficulty,first.map(({id})=>id).reverse());
      assert.equal(next.length,size,game.id+' '+difficulty);
      assert.equal(new Set(next.map(({id})=>id)).size,size,game.id+' '+difficulty);
      assert.ok(next.every(({id})=>!first.some((previous)=>previous.id===id)),game.id+' '+difficulty);
      if(difficulty==='hard'&&first.every(({tier})=>tier===2)){
        assert.ok(next.every(({tier})=>tier!==0),game.id);
      }
    }
  }
});

test('practice recycles least-recent questions when it exhausts the allowed tiers',()=>{
  const pool=questions('deep-earth',random(8),100,undefined,'hard')
    .filter(({tier})=>tier!==0);
  const recent=pool.map(({id})=>id);
  const round=questions('deep-earth',random(55),7,undefined,'hard',recent);
  assert.deepEqual(new Set(round.map(({id})=>id)),new Set(recent.slice(-7)));
});

test('curated and data-driven quizzes draw from a different question tier for each difficulty',()=>{
  for(const id of ['true-or-false','knowledge-battle','orbit-logic','element-lab','deep-earth','world-cup-vault']){
    for(const [difficulty,tier] of [['easy',0],['standard',1],['hard',2]] as const){
      const list=questions(id,random(3945),roundsByDifficulty[difficulty],undefined,difficulty);
      assert.ok(list.every((q)=>q.tier===tier),id+' '+difficulty);
    }
  }
});

test('hard capitals use credible alternatives and disambiguate cities with distinct official roles',()=>{
  const pool=questions('capital-challenge',random(55),100,undefined,'hard');
  const australia=pool.find((q)=>q.id==='aus')!;
  assert.equal(australia.choices[australia.correct].en,'Canberra');
  assert.deepEqual(australia.choices.map((choice)=>choice.en).sort(),['Canberra','Melbourne','Perth','Sydney']);
  const southAfrica=pool.find((q)=>q.id==='zaf')!;
  assert.match(southAfrica.prompt.en,/executive capital/);
  assert.equal(southAfrica.choices[southAfrica.correct].en,'Pretoria');
  assert.ok(southAfrica.choices.some((choice)=>choice.en==='Cape Town'));
  const indonesia=pool.find((q)=>q.id==='idn')!;
  assert.match(indonesia.prompt.en,/2023/);
  assert.equal(indonesia.choices[indonesia.correct].en,'Jakarta');
});

test('related flags, complete World Cup clues and alternating hard sequences have valid answers',()=>{
  const flag=questions('flag-master',random(44),100,undefined,'hard').find((q)=>q.id==='aus')!;
  assert.ok(flag.choices.every((option)=>['Australia','New Zealand','United Kingdom','United States','Greece'].includes(option.en)));
  const final=questions('world-cup-vault',random(5),120,undefined,'hard').find((q)=>q.id==='cup-final-2022')!;
  assert.equal(final.choices[final.correct].en,'Argentina – France');
  assert.equal(final.choices[final.correct].es,'Argentina – Francia');
  const hard=questions('number-sequence',random(1),28,undefined,'hard');
  assert.equal(new Set(hard.map((q)=>q.prompt.en)).size,hard.length);
  for(const q of hard){
    const [first,second,third,fourth,fifth]=q.prompt.en.split(' · ').map(Number);
    assert.equal(third-first,fifth-third,q.id);
    assert.equal(Number(q.choices[q.correct].en)-fourth,fourth-second,q.id);
  }
});

test('UTC daily questions rotate deterministically without repeating the immediately prior set',()=>{
  const today=dayNumber('2026-11-29');
  const set=(day:number)=>questions('flag-master',random(day),5,day);
  assert.deepEqual(set(today),questions('flag-master',random(today),5,today,'standard',set(today).map(({id})=>id)));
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

test('each game has its own generated WebP cover',()=>{
  assert.equal(new Set(games.map((game)=>gameCover(game))).size,games.length);
  const digests=games.map((game)=>createHash('sha256').update(readFileSync('public'+gameCover(game))).digest('hex'));
  assert.equal(new Set(digests).size,games.length);
});

test('varied Crossclub boards can be filled without repeating a player',()=>{
  const teams=new Set<string>();
  for(let i=1;i<=40;i++){
    const { rows, cols, cells }=crossingBoard(i,3);
    [...rows,...cols].forEach((club)=>teams.add(club));
    const solution=solveCrossing(cells);
    assert.ok(solution);
    assert.equal(new Set(Object.values(solution).map((player)=>player.name)).size,9);
  }
  assert.ok(teams.size>=12);
});

test('lineups can be entered by position and do not accept the same player twice',()=>{
  for(const match of matchLineups){
    assert.equal(match.slots.length,11);
    assert.equal(new Set(match.slots.map((slot)=>slot.name)).size,11);
    const keeper=match.slots[0];
    assert.equal(matchSolution(match,0,(keeper.aliases[0]??keeper.name),new Set())?.name,keeper.name);
    assert.equal(matchSolution(match,0,keeper.name,new Set([keeper.name])),undefined);
    assert.equal(matchSolution(match,1,keeper.name,new Set()),undefined);
  }
});

test('football filters produce scoped comparisons and World Cup hard rounds include scorer and match questions',()=>{
  for(const stat of ['goals','assists','saves','penalties','titles'] as const) {
    const list=comparisons('football-higher-lower',random(33),7,{stat,period:'all'});
    assert.ok(list.length>=5,stat);
    assert.ok(list.every(({a,z})=>a!==z));
  }
  for(let seed=0;seed<30;seed++){
    const quiz=questions('world-cup-vault',random(seed),7,undefined,'hard');
    assert.ok(quiz.some((q)=>q.id.startsWith('cup-scorer-')));
    assert.ok(quiz.some((q)=>q.id.startsWith('cup-match-')));
    assert.equal(new Set(quiz.map((q)=>q.prompt.en)).size,7);
  }
});

test('Radar advances each day and territory scoring rewards adjacent squares',()=>{
  const target=radarTarget(42,100);
  assert.notEqual(target.name,radarTarget(42,101).name);
  assert.equal(radarDistance(target,radarGuess(target.name)!).score,100);
  assert.equal(territoryScore([1,1,undefined,2],2,1),5);
  assert.equal(territoryScore([1,1,undefined,2],2,2),2);
});

test('football comparisons filter by an exact season',()=>{
  const currentSeason=comparisons('football-higher-lower',random(44),7,{stat:'goals',period:'2024/25'});
  assert.equal(currentSeason.length,7);
  assert.ok(currentSeason.every(({unit})=>unit.en==='Goals · Champions League 2024/25'));
});

test('World Cup does not repeat the same question in a daily round',()=>{
  for(let day=0;day<110;day++){
    const round=questions('world-cup-vault',random(day+1),7,day);
    assert.equal(new Set(round.map(({prompt})=>prompt.en)).size,7);
  }
});

test('expanded practice contains playable geography assets and keeps v1 daily geography/football rosters',()=>{
  const sizes=[['flag-master',48],['country-shape',48],['capital-challenge',48]] as const;
  const day=dayNumber('2026-12-02');
  for(const [id,size] of sizes){
    const deck=questions(id,random(111),100,undefined,'hard');
    assert.equal(deck.length,size,id);
    assert.equal(new Set(deck.map((q)=>q.id)).size,size,id);
    for(const q of deck)if(q.visual)assert.ok(existsSync('public'+q.visual),q.visual);
    assert.equal(questions(id,random(day),100,day,'hard').length,33,id);
  }
  for(const id of ['football-journey','guess-the-player']){
    assert.equal(written(id,random(9),100).length,practiceFootballers.length);
    assert.equal(written(id,random(day),100,day).length,footballers.length);
  }
  const countries=questions('capital-challenge',random(11),100);
  const added=countries.find((q)=>q.id==='aut')!;
  assert.equal(added.choices[added.correct].es,'Viena');
  assert.equal(radarDistance(radarGuess('Hristo Stoichkov')!,radarGuess('stoichkov')!).score,100);
});

test('each expanded question bank has unique playable prompts and answer choices in both languages',()=>{
  for(const game of games.filter((entry)=>entry.engine==='quiz')){
    for(const difficulty of ['easy','standard','hard'] as const){
      const deck=questions(game.id,random(521),1000,undefined,difficulty);
      for(const locale of locales){
        assert.equal(new Set(deck.map((q)=>q.visual??q.prompt[locale])).size,deck.length,game.id+' '+difficulty+' '+locale);
        for(const q of deck)assert.equal(new Set(q.choices.map((choice)=>choice[locale])).size,q.choices.length,q.id);
      }
    }
  }
});
