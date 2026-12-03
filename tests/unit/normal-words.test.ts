import assert from 'node:assert/strict';
import test from 'node:test';
import type { NormalAction } from '../../lib/games/normal-rank';
import { makeWordSearch } from '../../lib/games/puzzles';
import { crosswords, wordTrails } from '../../lib/games/word-data';
import { verifyNormalWords } from '../../lib/server/normal-words';

type Move=[kind:string,value?:NormalAction['value']];
const log=(...moves:Move[]):NormalAction[]=>moves.map(([kind,value],index)=>({kind,value,at:(index+1)*137}));

test('normal five-letter game uses the seeded dictionary word and waits for normal completion',()=>{
  assert.deepEqual(verifyNormalWords('daily-word',0,'en',log(['guess','otter'],['guess','horse'],['finish'])),{score:500,correct:1});
  assert.deepEqual(verifyNormalWords('daily-word',0,'es',log(['guess','tigre'],['finish'])),{score:600,correct:1});
  assert.deepEqual(verifyNormalWords('daily-word',0,'en',log(...['otter','other','oddly','mouse','goose','shark']
    .map(guess=>['guess',guess] as Move),['finish'])),{score:0,correct:0});
  assert.equal(verifyNormalWords('daily-word',0,'en',log(['guess','otter'],['finish'])),null);
  assert.equal(verifyNormalWords('daily-word',0,'en',log(['guess','zzzzz'],['guess','horse'],['finish'])),null);
  assert.equal(verifyNormalWords('daily-word',0,'en',log(['guess','horse'],['guess','otter'],['finish'])),null);
  assert.equal(verifyNormalWords('daily-word',0,'en',log(['guess','horse'])),null);
  assert.equal(verifyNormalWords('daily-word',0,'en',log(['guess','horse'],['finish',999])),null);
});

test('normal hangman validates unique actual guesses and uses the six-miss Standard limit',()=>{
  const move=(letter:string):Move=>['letter',letter];
  assert.deepEqual(verifyNormalWords('hangman',0,'en',log(...[...'XHORSE'].map(move),['finish'])),{score:500,correct:1});
  assert.deepEqual(verifyNormalWords('hangman',2,'es',log(...[...'RATON'].map(move),['finish'])),{score:600,correct:1});
  assert.deepEqual(verifyNormalWords('hangman',0,'en',log(...[...'ABCDGI'].map(move),['finish'])),{score:0,correct:0});
  assert.equal(verifyNormalWords('hangman',0,'en',log(...[...'ABCDG'].map(move),['finish'])),null);
  assert.equal(verifyNormalWords('hangman',0,'en',log(...[...'ABCDGGI'].map(move),['finish'])),null);
  assert.equal(verifyNormalWords('hangman',0,'en',log(...[...'HORSEÑ'].map(move),['finish'])),null);
});

test('normal Word Search verifies lines in its real tile layout, not client-reported hits',()=>{
  for(const locale of ['en','es'] as const){
    const words=wordTrails[locale][0],paths=makeWordSearch(words,9,0).positions;
    const good:Move[]=Object.values(paths).flatMap(path=>[['pick',path.at(-1)!],['pick',path[0]]]);
    assert.deepEqual(verifyNormalWords('word-search',0,locale,log(...good,['finish'])),{score:600,correct:6});
    assert.equal(verifyNormalWords('word-search',0,locale,log(...good,['pick',0],['finish'])),null);
    const partial=good.slice(0,2);
    assert.deepEqual(verifyNormalWords('word-search',0,locale,log(['pick',0],['pick',11],...partial,...partial,['finish'])),{score:100,correct:1});
    assert.deepEqual(verifyNormalWords('word-search',0,locale,log(['finish'])),{score:0,correct:0});
    assert.equal(verifyNormalWords('word-search',0,locale,log(['pick',81],['finish'])),null);
    assert.equal(verifyNormalWords('word-search',0,locale,log(['pick',1.25],['finish'])),null);
  }
});

test('normal crossword preserves its shared editable cell and requires a successful check',()=>{
  for(const locale of ['en','es'] as const)for(let seed=0;seed<4;seed++){
    const {across,down}=crosswords[locale][seed];
    const column=[...across].findIndex(letter=>down.includes(letter));
    const row=down.indexOf(across[column]), cross=row*across.length+column;
    const values=[...across].map((letter,i)=>[row*across.length+i,letter.charCodeAt(0)]);
    values.push(...[...down].filter((_,i)=>i!==row).map((letter,i)=>[(i>=row?i+1:i)*across.length+column,letter.charCodeAt(0)]));
    const entries=values.map(entry=>['cell',entry] as Move);
    assert.deepEqual(verifyNormalWords('crossword-challenge',seed,locale,log(['check'],...entries,['check'],['finish'])),{score:100,correct:2});
    assert.equal(verifyNormalWords('crossword-challenge',seed,locale,log(...entries,['finish'])),null);
    assert.equal(verifyNormalWords('crossword-challenge',seed,locale,log(...entries,['cell',[cross,0]],['check'],['finish'])),null);
    assert.equal(verifyNormalWords('crossword-challenge',seed,locale,log(...entries,['cell',[99,79]],['check'],['finish'])),null);
    assert.equal(verifyNormalWords('crossword-challenge',seed,locale,log(...entries,['check'],['check'],['finish'])),null);
  }
});

test('normal seven letters checks the central letter, dictionary, duplicates, and pangram bonus',()=>{
  assert.deepEqual(verifyNormalWords('seven-letters',1,'en',log(['word','CAMP'],['word','CAMPERS'],['finish'])),{score:160,correct:2});
  assert.deepEqual(verifyNormalWords('seven-letters',3,'es',log(['word','CALCETA'],['finish'])),{score:70,correct:1});
  assert.deepEqual(verifyNormalWords('seven-letters',1,'en',log(['finish'])),{score:0,correct:0});
  assert.equal(verifyNormalWords('seven-letters',1,'en',log(['word','MARES'],['finish'])),null);
  assert.equal(verifyNormalWords('seven-letters',1,'en',log(['word','CAST'],['finish'])),null);
  assert.equal(verifyNormalWords('seven-letters',1,'en',log(['word','CCCC'],['finish'])),null);
  assert.equal(verifyNormalWords('seven-letters',1,'en',log(['word','CAMPERS'],['word','CAMPERS'],['finish'])),null);
});

test('normal word replays reject undefined games, non-integer seeds, and malformed timing',()=>{
  const transcript=log(['word','CAMP'],['finish']);
  assert.equal(verifyNormalWords('unknown-game',1,'en',transcript),null);
  assert.equal(verifyNormalWords('seven-letters',NaN,'en',transcript),null);
  assert.equal(verifyNormalWords('seven-letters',1,'en',[]),null);
  transcript[1].at=0;
  assert.equal(verifyNormalWords('seven-letters',1,'en',transcript),null);
});
