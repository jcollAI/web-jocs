import type { Locale } from '@/lib/i18n';
import type { NormalAction } from '@/lib/games/normal-rank';
import { makeWordSearch, pathBetween } from '@/lib/games/puzzles';
import { modulo } from '@/lib/games/random';
import {
  answerWords, crosswords, dictionaries, forges, normalizeWord, wordTrails,
} from '@/lib/games/word-data';

type Result = { score:number; correct?:number };
const EN_ALPHABET='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const ES_ALPHABET=EN_ALPHABET.slice(0,14)+'Ñ'+EN_ALPHABET.slice(14);

function choose<T>(pool:readonly T[],seed:number):T {
  return pool[modulo(seed,pool.length)];
}

function wordFive(seed:number,locale:Locale,actions:readonly NormalAction[]):Result|null {
  const answer=normalizeWord(choose(answerWords(locale,true),seed).word,locale);
  let solved=false;
  if(actions.length>6)return null;
  for(const action of actions){
    if(solved||action.kind!=='guess'||typeof action.value!=='string')return null;
    const guess=action.value;
    if(guess.length!==5||normalizeWord(guess,locale)!==guess||!dictionaries[locale].has(guess))return null;
    solved=guess===answer;
  }
  if(!solved&&actions.length!==6)return null;
  return {score:solved?(7-actions.length)*100:0,correct:Number(solved)};
}

function hangman(seed:number,locale:Locale,actions:readonly NormalAction[]):Result|null {
  // Standard has no length filter. Easy and Hard stay practice-only.
  const answer=normalizeWord(choose(answerWords(locale),seed).word,locale).toUpperCase();
  const needed=new Set(answer), letters=new Set<string>();
  const alphabet=locale==='es'?ES_ALPHABET:EN_ALPHABET;
  const max=6;
  let errors=0;
  let won=false;
  for(const action of actions){
    if(won||errors>=max||action.kind!=='letter'||typeof action.value!=='string')return null;
    const letter=action.value;
    if(letter.length!==1||!alphabet.includes(letter)||letters.has(letter))return null;
    letters.add(letter);
    if(!needed.delete(letter))errors++;
    won=needed.size===0;
  }
  if(!won&&errors!==max)return null;
  return {score:won?(max-errors)*100:0,correct:Number(won)};
}

function wordSearch(seed:number,locale:Locale,actions:readonly NormalAction[]):Result|null {
  const size=9;
  const words=choose(wordTrails[locale],seed).slice(0,6);
  const {tiles}=makeWordSearch(words,size,seed);
  const found=new Set<string>();
  let start:number|undefined;
  for(const action of actions){
    if(found.size===words.length||action.kind!=='pick'||typeof action.value!=='number')return null;
    const index=action.value;
    if(!Number.isInteger(index)||index<0||index>=tiles.length)return null;
    if(start===undefined){start=index;continue;}
    const spelled=pathBetween(start,index,size).map(i=>tiles[i]).join('');
    const reverse=[...spelled].reverse().join('');
    const word=words.find(entry=>entry===spelled||entry===reverse);
    if(word)found.add(word);
    start=undefined;
  }
  // The normal game allows ending before all words, even with no matches.
  return {score:found.size*100,correct:found.size};
}

function crossword(seed:number,locale:Locale,actions:readonly NormalAction[]):Result|null {
  const {across,down}=choose(crosswords[locale],seed);
  const intersection=[...across].findIndex(letter=>down.includes(letter));
  const acrossRow=down.indexOf(across[intersection]);
  const cells=Array.from({length:across.length*down.length},(_,position)=>{
    const x=position%across.length,y=Math.floor(position/across.length);
    return y===acrossRow?across[x]:x===intersection?down[y]:'';
  });
  const letters=Array<string>(cells.length).fill('');
  let solved=false;
  for(const action of actions){
    if(solved)return null;
    if(action.kind==='check'){
      if(action.value!==undefined)return null;
      solved=cells.every((letter,i)=>!letter||letters[i]===letter);
    }else if(action.kind==='cell'&&Array.isArray(action.value)&&action.value.length===2){
      const [i,code]=action.value;
      if(!Number.isInteger(i)||i<0||i>=cells.length||!cells[i]||!Number.isInteger(code)||code<0||code>0xffff)return null;
      const letter=code===0?'':String.fromCharCode(code);
      if(normalizeWord(letter,locale).toUpperCase().slice(0,1)!==letter)return null;
      letters[i]=letter;
    }else return null;
  }
  return solved?{score:100,correct:2}:null;
}

function sevenLetters(seed:number,locale:Locale,actions:readonly NormalAction[]):Result|null {
  const letters=choose(forges[locale],seed);
  const found=new Set<string>();
  let score=0;
  for(const action of actions){
    if(action.kind!=='word'||typeof action.value!=='string')return null;
    const word=action.value;
    if(word.length<4||!word.includes(letters[0])||[...word].some(letter=>!letters.includes(letter))
      ||!dictionaries[locale].has(word.toLowerCase())||found.has(word))return null;
    found.add(word);
    score+=word.length*10+(new Set(word).size===7?50:0);
  }
  return {score,correct:found.size};
}

/** Replay standard, unfiltered normal word games. Only the server-issued seed and locale select content. */
export function verifyNormalWords(gameId:string,seed:number,locale:Locale,actions:readonly NormalAction[]):Result|null {
  if(!Number.isSafeInteger(seed)||!actions.length)return null;
  let last=-1;
  for(const action of actions){
    if(!Number.isFinite(action.at)||action.at<0||action.at<last)return null;
    last=action.at;
  }
  const finish=actions.at(-1)!;
  if(finish.kind!=='finish'||finish.value!==undefined)return null;
  const gameplay=actions.slice(0,-1);
  switch(gameId){
    case 'daily-word': return wordFive(seed,locale,gameplay);
    case 'hangman': return hangman(seed,locale,gameplay);
    case 'word-search': return wordSearch(seed,locale,gameplay);
    case 'crossword-challenge': return crossword(seed,locale,gameplay);
    case 'seven-letters': return sevenLetters(seed,locale,gameplay);
    default: return null;
  }
}
