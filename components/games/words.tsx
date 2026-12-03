'use client';

import { useMemo, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { say } from '@/lib/i18n';
import { modulo } from '@/lib/games/random';
import { makeWordSearch, pathBetween } from '@/lib/games/puzzles';
import { answerWords, crosswords, dictionaries, forges, normalizeWord, wordFeedback, wordTrails } from '@/lib/games/word-data';
import type { RunProps } from './types';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function WordFive({ locale, seed, day, difficulty, onFinish, record }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const pool = answerWords(locale,true);
  const clue = pool[modulo(day??seed,pool.length)];
  const answer = normalizeWord(clue.word,locale);
  const [guesses,setGuesses] = useState<string[]>([]);
  const [value,setValue] = useState('');
  const [message,setMessage] = useState('');
  const solved = guesses.at(-1)===answer;
  const closed = solved||guesses.length===6;
  function submit() {
    if(closed)return;
    const guess=normalizeWord(value,locale);
    if(guess.length!==5||!/^\p{L}+$/u.test(guess)){
      setMessage(t('Enter five letters.','Escribe cinco letras.'));
      return;
    }
    if(!dictionaries[locale].has(guess)){
      setMessage(t('This word is outside the game dictionary.','La palabra no está en el diccionario del juego.'));
      return;
    }
    record?.('guess',guess);
    setGuesses([...guesses,guess]);
    setValue('');
    setMessage('');
  }
  const marks=guesses.map((guess)=>wordFeedback(answer,guess));
  return <div className="exercise">
    <h2>{t('Find the five letters','Encuentra las cinco letras')}</h2>
    {difficulty!=='hard' && <span className="counter"><Lightbulb style={{display:'inline'}} size={14}/> {clue.category[locale]}</span>}
    <div className="tile-grid" style={{gridTemplateColumns:'repeat(5,1fr)',width:'min(100%,285px)'}}>
      {Array.from({length:30},(_,position)=>{
        const row=Math.floor(position/5),col=position%5;
        const mark=marks[row]?.[col];
        const letter=guesses[row]?.[col]??(row===guesses.length?value[col]:'')??'';
        const status=mark==='right'?t('correct position','posición correcta'):mark==='near'?t('other position','otra posición'):t('not present','ausente');
        return <span key={position} className={'tile '+(mark??'')} aria-label={mark?letter+' · '+status:undefined}>{letter.toUpperCase()}{mark==='right'?'·':mark==='near'?'◌':''}</span>;
      })}
    </div>
    <p>{t('Dot: right position. Circle: another position.','Punto: posición correcta. Círculo: otra posición.')}</p>
    {!closed && <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Five-letter guess','Tu palabra de cinco letras')}<input maxLength={5} value={value} autoComplete="off" autoCapitalize="none"
        onChange={(event)=>setValue(event.target.value.replace(/[^\p{L}]/gu,''))}/></label>
      <button className="btn primary" type="submit">{t('Check word','Comprobar palabra')}</button>
    </form>}
    <p role="status" className={message?'error-text':'success-text'}>{closed?t('The word was','La palabra era')+' '+clue.word.toUpperCase():message}</p>
    {closed && <div><button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(solved?(7-guesses.length)*100:0,
      (solved ? String(guesses.length) : '—')+'/6');}}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}

export function Hangman({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const pool=answerWords(locale).filter(({word})=>difficulty==='easy'?word.length<=5:difficulty==='hard'?word.length>=6:true);
  const clue=pool[modulo(seed,pool.length)];
  const answer=normalizeWord(clue.word,locale).toUpperCase();
  const [letters,setLetters]=useState<string[]>([]);
  const max=difficulty==='hard'?4:6;
  const errors=letters.filter((letter)=>!answer.includes(letter)).length;
  const won=[...answer].every((letter)=>letters.includes(letter));
  const done=won||errors===max;
  return <div className="exercise">
    <h2>{clue.category[locale]}</h2>
    <span className="counter">{t('Lights left','Luces restantes')} {max-errors} / {max}</span>
    <div className="lanterns" aria-hidden="true">{Array.from({length:max},(_,i)=><Lightbulb key={i} size={24} fill={i<max-errors?'#ffd079':'none'} />)}</div>
    <div className="tile-grid" style={{gridTemplateColumns:'repeat('+answer.length+',1fr)'}}>
      {[...answer].map((letter,index)=><span key={index} className="tile">{letters.includes(letter)||done?clue.word[index].toUpperCase():'_'}</span>)}
    </div>
    <div className="controls keyboard">{[...(locale==='es' ? alphabet.slice(0,14)+'Ñ'+alphabet.slice(14) : alphabet)].map((letter)=><button key={letter} type="button" disabled={done||letters.includes(letter)}
      onClick={()=>{if(done||letters.includes(letter))return;record?.('letter',letter);setLetters([...letters,letter]);}}>{letter}</button>)}</div>
    {done&&<div><button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(won?(max-errors)*100:0);}}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}

export function WordSearch({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='easy'?7:difficulty==='hard'?11:9;
  const words=wordTrails[locale][modulo(seed,wordTrails[locale].length)].slice(0,difficulty==='easy'?4:6);
  const {tiles,positions}=useMemo(()=>makeWordSearch(wordTrails[locale][modulo(seed,wordTrails[locale].length)].slice(0,difficulty==='easy'?4:6),size,seed),[locale,size,seed,difficulty]);
  const [start,setStart]=useState<number>();
  const [found,setFound]=useState<Record<string,number[]>>({});
  const [message,setMessage]=useState('');
  const complete=Object.keys(found).length===words.length;
  const highlighted=new Set(Object.values(found).flat());
  function pick(position:number) {
    if(complete) return;
    record?.('pick',position);
    if(start===undefined){setStart(position);setMessage('');return;}
    const line=pathBetween(start,position,size);
    const spelled=line.map((i)=>tiles[i]).join('');
    const word=words.find((entry)=>entry===spelled||entry===[...spelled].reverse().join(''));
    if(word&&!found[word]){
      setFound({...found,[word]:line});
      setMessage(word);
    }else setMessage(t('Select the endpoints of a remaining word.','Selecciona los dos extremos de una palabra pendiente.'));
    setStart(undefined);
  }
  return <div className="exercise">
    <h2>{t('Follow the letters','Sigue las letras')}</h2>
    <div className="row">{words.map((word)=><span key={word} className={'tag '+(found[word]?'success-text':'')}>{found[word]?'✓ ':''}{word}</span>)}</div>
    <div className="tile-grid" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>{tiles.map((letter,index)=><button key={index} className={'tile '+(highlighted.has(index)?'right ':'')+(index===start?'selected':'')}
      aria-label={letter+' · '+(Math.floor(index/size)+1)+', '+(index%size+1)} type="button" onClick={()=>pick(index)}>{letter}</button>)}</div>
    <p role="status">{message}</p>
    <div><button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(Object.keys(found).length*100);}}>
      {complete?t('See results','Ver resultados'):t('End run','Terminar partida')}</button></div>
    {difficulty==='easy'&&<small className="muted">{t('Some words run backwards.','Algunas palabras se leen al revés.')} · {Object.keys(positions).length}</small>}
  </div>;
}

export function Crossword({ locale, seed, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const crossword=crosswords[locale][modulo(seed,crosswords[locale].length)];
  const {across,down,acrossClue,downClue}=crossword;
  const intersection=[...across].findIndex((letter)=>down.includes(letter));
  const acrossRow=down.indexOf(across[intersection]);
  const cells=Array.from({length:across.length*down.length},(_,position)=>{
    const x=position%across.length,y=Math.floor(position/across.length);
    return y===acrossRow?across[x]:x===intersection?down[y]:'';
  });
  const [values,setValues]=useState<Record<number,string>>({});
  const [message,setMessage]=useState('');
  const [solved,setSolved]=useState(false);
  function check(){
    record?.('check');
    const correct=cells.every((letter,i)=>!letter||values[i]===letter);
    setSolved(correct);
    setMessage(correct?t('Every letter fits.','Todas las letras encajan.'):t('Check the crossing and try again.','Revisa el cruce y vuelve a intentarlo.'));
  }
  return <div className="exercise">
    <h2>{t('Two words, one crossing','Dos palabras, un cruce')}</h2>
    <p><b>{t('Across','Horizontal')}</b> {acrossClue} ({across.length})</p>
    <p><b>{t('Down','Vertical')}</b> {downClue} ({down.length})</p>
    <div className="tile-grid cross-grid" style={{gridTemplateColumns:'repeat('+across.length+',1fr)'}}>{cells.map((letter,i)=>letter?
      <input key={i} className={'tile '+(solved?'right':'')} type="text" value={values[i]??''} autoComplete="off" maxLength={1}
        aria-label={t('Letter','Letra')+' '+(Math.floor(i/across.length)+1)+', '+(i%across.length+1)}
        onChange={(event)=>{
          const letter=normalizeWord(event.target.value,locale).toUpperCase().slice(0,1);
          record?.('cell',[i,letter.charCodeAt(0)||0]);
          setValues({...values,[i]:letter});
        }} disabled={solved}/>:<span key={i}/>)}</div>
    <p role="status">{message}</p><div><button className="btn primary" type="button" onClick={solved?()=>{record?.('finish');onFinish(100);}:check}>
      {solved?t('See results','Ver resultados'):t('Check letters','Comprobar letras')}</button></div>
  </div>;
}

export function SevenLetters({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const options=forges[locale];
  const letters=options[modulo(seed,options.length)];
  const [value,setValue]=useState('');
  const [words,setWords]=useState<string[]>([]);
  const [message,setMessage]=useState('');
  const goal=difficulty==='easy'?4:difficulty==='hard'?10:7;
  const score=words.reduce((total,word)=>total+word.length*10+(new Set(word).size===7?50:0),0);
  function submit(){
    const word=normalizeWord(value,locale).toUpperCase();
    if(word.length<4||!word.includes(letters[0])||[...word].some((letter)=>!letters.includes(letter))){
      setMessage(t('Use at least four letters from the set, including the center letter.','Usa al menos cuatro letras del conjunto, incluida la central.'));
    }else if(!dictionaries[locale].has(word.toLowerCase()))setMessage(t('This word is outside the game dictionary.','La palabra no está en el diccionario del juego.'));
    else if(words.includes(word))setMessage(t('Already found.','Ya encontrada.'));
    else{record?.('word',word);setWords([...words,word]);setMessage(t('Word accepted.','Palabra aceptada.'));setValue('');}
  }
  return <div className="exercise">
    <h2>{t('Build words','Forma palabras')}</h2>
    <span className="counter">{words.length} / {goal} · {score} pts</span>
    <div className="controls">{[...letters].map((letter,i)=><button key={letter} className={i===0?'required-letter':''} type="button"
      aria-label={i===0?t('Required letter','Letra obligatoria')+' '+letter:letter} onClick={()=>setValue(value+letter)}>{letter}</button>)}</div>
    <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Your word','Tu palabra')}<input value={value} maxLength={20} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/></label>
      <div className="row"><button className="btn primary" type="submit">{t('Add word','Añadir palabra')}</button>
        <button className="btn secondary" type="button" onClick={()=>{record?.('finish');onFinish(score);}}>{words.length>=goal?t('See results','Ver resultados'):t('End run','Terminar partida')}</button></div>
    </form>
    <p role="status">{message}</p>{words.length>0&&<p>{words.join(' · ')}</p>}
  </div>;
}
