import type { RankCell, RankContext, RankResult, RankedEngine } from '@/lib/games/ranked-play';
import { makeWordSearch, pathBetween } from '@/lib/games/puzzles';
import { modulo } from '@/lib/games/random';
import {
  answerWords, crosswords, dictionaries, forges, normalizeWord, wordFeedback, wordTrails,
} from '@/lib/games/word-data';

const t = ({locale}: RankContext, en: string, es: string) => locale === 'es' ? es : en;
const choose = <T>(pool: readonly T[], seed: number) => pool[modulo(seed, pool.length)];
const wordGuess = (value:string,ctx:RankContext,prefix:string,max:number):string|null => {
  if(!value.startsWith(prefix)||value.length>prefix.length+max*3)return null;
  const word=normalizeWord(value.slice(prefix.length),ctx.locale);
  return word.length>0&&word.length<=max&&/^\p{L}+$/u.test(word)?word:null;
};
const indexValue=(value:string,prefix:string,max:number) => {
  if(!value.startsWith(prefix))return null;
  const rest=value.slice(prefix.length);
  if(!/^(?:0|[1-9]\d{0,2})$/.test(rest))return null;
  const index=Number(rest);
  return index<max?index:null;
};

type WordFiveState={answer:string;clue:string;guesses:string[]};
const dailyWord:RankedEngine<WordFiveState>={
  metric:'points',
  start(ctx){
    const clue=choose(answerWords(ctx.locale,true),ctx.seed);
    return {answer:normalizeWord(clue.word,ctx.locale),clue:clue.category[ctx.locale],guesses:[]};
  },
  view(state,ctx){
    const done=state.guesses.at(-1)===state.answer||state.guesses.length>=6;
    const marks=state.guesses.map(guess=>wordFeedback(state.answer,guess));
    return {
      prompt:t(ctx,'Find the five letters','Encuentra las cinco letras'),
      detail:state.clue+' · '+state.guesses.length+'/6\n'+t(ctx,'A dot marks the right position; a circle marks another position.','Un punto indica la posición correcta; un círculo, otra posición.')+
        (done?'\n'+t(ctx,'The word was: ','La palabra era: ')+state.answer.toUpperCase():''),
      grid:{columns:5,cells:Array.from({length:30},(_,index):RankCell=>{
        const row=Math.floor(index/5),col=index%5,mark=marks[row]?.[col];
        const letter=state.guesses[row]?.[col]?.toUpperCase()??'';
        return mark==='right'?{label:letter+'·',tone:'good',aria:letter+' · '+t(ctx,'correct position','posición correcta')}:
          mark==='near'?{label:letter+'◌',tone:'accent',aria:letter+' · '+t(ctx,'another position','otra posición')}:
          mark==='absent'?{label:letter,tone:'muted',aria:letter+' · '+t(ctx,'not present','ausente')}:{label:''};
      })},
      ...(!done&&{input:{label:t(ctx,'Five-letter guess','Palabra de cinco letras'),prefix:'guess:',maxLength:5}}),
    };
  },
  step(state,value,ctx){
    if(state.guesses.length>=6||state.guesses.at(-1)===state.answer)return null;
    const guess=wordGuess(value,ctx,'guess:',5);
    if(!guess||guess.length!==5||!dictionaries[ctx.locale].has(guess))return null;
    const guesses=[...state.guesses,guess], won=guess===state.answer;
    const result=won||guesses.length===6?{score:won?(7-guesses.length)*100:0,correct:Number(won),moves:guesses.length}:undefined;
    return {state:{...state,guesses},result};
  },
};

const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const spanishAlphabet=alphabet.slice(0,14)+'Ñ'+alphabet.slice(14);
const MAX_HANGMAN_ERRORS=6;
type HangmanState={answer:string;display:string;clue:string;letters:string[]};
const hangmanErrors=(state:HangmanState)=>state.letters.filter(letter=>!state.answer.includes(letter)).length;
const hangmanWon=(state:HangmanState)=>[...state.answer].every(letter=>state.letters.includes(letter));
const hangman:RankedEngine<HangmanState>={
  metric:'points',
  start(ctx){
    const clue=choose(answerWords(ctx.locale),ctx.seed);
    return {answer:normalizeWord(clue.word,ctx.locale).toUpperCase(),display:clue.word.toUpperCase(),clue:clue.category[ctx.locale],letters:[]};
  },
  view(state,ctx){
    const errors=hangmanErrors(state), done=errors>=MAX_HANGMAN_ERRORS||hangmanWon(state);
    return {
      prompt:state.clue,
      detail:t(ctx,'Lights left: ','Luces restantes: ')+(MAX_HANGMAN_ERRORS-errors)+' / '+MAX_HANGMAN_ERRORS,
      grid:{columns:state.answer.length,cells:[...state.answer].map((letter,i):RankCell=>
        done||state.letters.includes(letter)?{label:state.display[i],tone:state.letters.includes(letter)?'good':'bad'}:{label:'_'},
      )},
      ...(!done&&{buttons:[...(ctx.locale==='es'?spanishAlphabet:alphabet)].map(letter=>({
        label:letter,value:'letter:'+letter,disabled:state.letters.includes(letter),
        ...(state.letters.includes(letter)&&{tone:state.answer.includes(letter)?'good' as const:'bad' as const}),
      }))}),
    };
  },
  step(state,value,ctx){
    if(hangmanErrors(state)>=MAX_HANGMAN_ERRORS||hangmanWon(state))return null;
    const input=wordGuess(value,ctx,'letter:',1),letter=input?.toUpperCase();
    if(!letter||!(ctx.locale==='es'?spanishAlphabet:alphabet).includes(letter)||state.letters.includes(letter))return null;
    const next={...state,letters:[...state.letters,letter]}, errors=hangmanErrors(next), won=hangmanWon(next);
    return {state:next,result:won||errors===MAX_HANGMAN_ERRORS?{score:won?(MAX_HANGMAN_ERRORS-errors)*100:0,correct:Number(won),moves:next.letters.length}:undefined};
  },
};

const TRAIL_SIZE=9;
type TrailState={tiles:string[];words:string[];start?:number;found:Record<string,number[]>;moves:number;incorrect:boolean;closed:boolean};
const trailScore=(s:TrailState):RankResult=>({score:Object.keys(s.found).length*100,correct:Object.keys(s.found).length,moves:s.moves});
const trail:RankedEngine<TrailState>={
  metric:'points',
  start(ctx){
    const words=choose(wordTrails[ctx.locale],ctx.seed);
    return {tiles:makeWordSearch(words,TRAIL_SIZE,ctx.seed).tiles,words:[...words],found:{},moves:0,incorrect:false,closed:false};
  },
  view(state,ctx){
    const highlight=new Set(Object.values(state.found).flat());
    return {
      prompt:t(ctx,'Follow the letters','Sigue las letras'),
      detail:state.words.map(word=>(Object.hasOwn(state.found,word)?'✓ ':'')+word).join(' · ')+'\n'+
        (state.incorrect?t(ctx,'This line is not a remaining word.','Esta línea no es una palabra pendiente.'):
          t(ctx,'Select the two ends of a remaining word.','Selecciona los dos extremos de una palabra pendiente.')),
      grid:{columns:TRAIL_SIZE,cells:state.tiles.map((label,i):RankCell=>({
        label,value:'pick:'+i,disabled:state.closed,
        tone:state.start===i?'active':highlight.has(i)?'good':undefined,
        aria:label+' · '+(Math.floor(i/TRAIL_SIZE)+1)+', '+(i%TRAIL_SIZE+1),
      }))},
      ...(!state.closed&&{buttons:[{label:t(ctx,'End run','Terminar partida'),value:'finish',disabled:!Object.keys(state.found).length}]}),
    };
  },
  step(state,value){
    if(state.closed)return null;
    if(value==='finish'){
      if(!Object.keys(state.found).length)return null;
      return {state:{...state,closed:true},result:trailScore(state)};
    }
    const index=indexValue(value,'pick:',state.tiles.length);
    if(index===null)return null;
    if(state.start===undefined)return {state:{...state,start:index,incorrect:false}};
    const line=pathBetween(state.start,index,TRAIL_SIZE), spelling=line.map(i=>state.tiles[i]).join('');
    const reverse=[...spelling].reverse().join(''), found=state.words.find(word=>
      (word===spelling||word===reverse)&&!Object.hasOwn(state.found,word));
    const next={...state,start:undefined,moves:state.moves+1,incorrect:!found,
      found:found?{...state.found,[found]:line}:state.found};
    next.closed=Object.keys(next.found).length===next.words.length;
    return {state:next,result:next.closed?trailScore(next):undefined};
  },
};

type CrosswordState={
  columns:number; expected:string[]; acrossIndices:number[]; downIndices:number[];
  acrossClue:string; downClue:string; entered:Record<number,string>;
  active:number; inputMode:'letter'|'across'|'down'; checked:boolean; done:boolean; moves:number;
};
const crossword:RankedEngine<CrosswordState>={
  metric:'time',
  start(ctx){
    const {across,down,acrossClue,downClue}=choose(crosswords[ctx.locale],ctx.seed);
    const columns=across.length;
    const cross=[...across].findIndex(letter=>down.includes(letter));
    const row=down.indexOf(across[cross]);
    const acrossIndices=Array.from({length:columns},(_,i)=>row*columns+i);
    const downIndices=Array.from({length:down.length},(_,i)=>i*columns+cross);
    const expected=Array<string>(columns*down.length).fill('');
    acrossIndices.forEach((v,i)=>{expected[v]=across[i];});
    downIndices.forEach((v,i)=>{expected[v]=down[i];});
    return {columns,expected,acrossIndices,downIndices,acrossClue,downClue,
      entered:{},active:acrossIndices[0],inputMode:'across',checked:false,done:false,moves:0};
  },
  view(state,ctx){
    const length=state.inputMode==='across'?state.acrossIndices.length:state.inputMode==='down'?state.downIndices.length:1;
    const selected=state.inputMode==='across'?new Set(state.acrossIndices):state.inputMode==='down'?new Set(state.downIndices):new Set([state.active]);
    return {
      prompt:t(ctx,'Two words, one crossing','Dos palabras, un cruce'),
      detail:t(ctx,'Across: ','Horizontal: ')+state.acrossClue+' ('+state.acrossIndices.length+')\n'+
        t(ctx,'Down: ','Vertical: ')+state.downClue+' ('+state.downIndices.length+')'+
        (state.checked&&!state.done?'\n'+t(ctx,'Check the crossing and try again.','Revisa el cruce y vuelve a intentarlo.'):''),
      grid:{columns:state.columns,cells:state.expected.map((slot,i):RankCell=>slot?{
        label:state.entered[i]??'·',value:'select:'+i,disabled:state.done,
        tone:state.done?'good':selected.has(i)?'active':undefined,
        aria:t(ctx,'Letter','Letra')+' '+(Math.floor(i/state.columns)+1)+', '+(i%state.columns+1)+
          (state.entered[i]?' · '+state.entered[i]:''),
      }:{label:'',tone:'muted'})},
      ...(!state.done&&{
        input:{label:state.inputMode==='letter'?t(ctx,'Your letter','Tu letra'):state.inputMode==='across'?
          t(ctx,'Across answer','Respuesta horizontal'):t(ctx,'Down answer','Respuesta vertical'),
        prefix:'fill:',maxLength:length},
        buttons:[
          {label:t(ctx,'Across','Horizontal'),value:'across',tone:state.inputMode==='across'?'active':undefined},
          {label:t(ctx,'Down','Vertical'),value:'down',tone:state.inputMode==='down'?'active':undefined},
          {label:t(ctx,'Check letters','Comprobar letras'),value:'check',disabled:state.expected.some((letter,i)=>!!letter&&!state.entered[i])},
        ],
      }),
    };
  },
  step(state,value,ctx){
    if(state.done)return null;
    if(value==='check'){
      if(state.expected.some((letter,i)=>!!letter&&!state.entered[i]))return null;
      const done=state.expected.every((letter,i)=>!letter||letter===state.entered[i]);
      return {state:{...state,checked:true,done},result:done?{score:0,correct:2,moves:state.moves}:undefined};
    }
    if(value==='across'||value==='down')return {state:{...state,inputMode:value}};
    const index=indexValue(value,'select:',state.expected.length);
    if(index!==null&&state.expected[index])return {state:{...state,active:index,inputMode:'letter'}};
    const target=state.inputMode==='across'?state.acrossIndices:state.inputMode==='down'?state.downIndices:[state.active];
    const word=wordGuess(value,ctx,'fill:',target.length);
    if(!word||word.length!==target.length)return null;
    const entered={...state.entered};
    target.forEach((i,j)=>{entered[i]=word[j].toUpperCase();});
    return {state:{...state,entered,checked:false,moves:state.moves+1}};
  },
};

type ForgeState={letters:string;words:string[];score:number;closed:boolean};
const forge:RankedEngine<ForgeState>={
  metric:'points',
  start(ctx){return {letters:choose(forges[ctx.locale],ctx.seed),words:[],score:0,closed:false};},
  view(state,ctx){
    return {
      prompt:t(ctx,'Build words','Forma palabras'),
      detail:t(ctx,'Use four or more letters, including the highlighted letter. Letters can repeat.',
        'Usa al menos cuatro letras, incluida la letra destacada. Las letras pueden repetirse.')+
        '\n'+state.words.length+' · '+state.score+' '+t(ctx,'points','puntos')+
        (state.words.length?'\n'+state.words.join(' · '):''),
      grid:{columns:7,cells:[...state.letters].map((letter,i)=>({label:letter,tone:i===0?'active':undefined,
        aria:i===0?t(ctx,'Required letter: ','Letra obligatoria: ')+letter:letter}))},
      ...(!state.closed&&{input:{label:t(ctx,'Your word','Tu palabra'),prefix:'word:',maxLength:20},
        buttons:[{label:t(ctx,'End run','Terminar partida'),value:'finish',disabled:state.words.length===0}]}),
    };
  },
  step(state,value,ctx){
    if(state.closed)return null;
    if(value==='finish')return state.words.length?{state:{...state,closed:true},
      result:{score:state.score,correct:state.words.length,moves:state.words.length}}:null;
    const guess=wordGuess(value,ctx,'word:',20), word=guess?.toUpperCase();
    if(!guess||!word||word.length<4||!word.includes(state.letters[0])
      ||[...word].some(letter=>!state.letters.includes(letter))
      ||!dictionaries[ctx.locale].has(guess)||state.words.includes(word)||state.words.length>=100)return null;
    const score=state.score+word.length*10+(new Set(word).size===7?50:0);
    return {state:{...state,words:[...state.words,word],score}};
  },
};

export const wordEngines={
  'daily-word':dailyWord,
  'hangman':hangman,
  'word-search':trail,
  'crossword-challenge':crossword,
  'seven-letters':forge,
};
