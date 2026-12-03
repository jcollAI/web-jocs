'use client';

import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { Lightbulb } from 'lucide-react';
import { say } from '@/lib/i18n';
import { modulo } from '@/lib/games/random';
import { makeWordSearch, pathBetween } from '@/lib/games/puzzles';
import { answerWords, crosswords, dictionaries, forges, normalizeWord, wordFeedback, wordTrails } from '@/lib/games/word-data';
import type { RunProps } from './types';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

export function WordFive({ locale, seed, day, difficulty, onFinish }: RunProps) {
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
    <p>{t('Dot: right position. Circle: another position. Unmarked: no match for that letter.','Punto: posición correcta. Círculo: otra posición. Sin marca: esa letra no coincide.')}</p>
    {!closed&&<p className="muted">{t('Guesses left:','Intentos restantes:')} {6-guesses.length}</p>}
    {!closed && <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Five-letter guess','Tu palabra de cinco letras')}<input maxLength={5} value={value} autoComplete="off" autoCapitalize="none" spellCheck={false}
        onChange={(event)=>{setValue(event.target.value.normalize('NFC').replace(/[^\p{L}]/gu,''));setMessage('');}}/></label>
      <button className="btn primary" type="submit">{t('Check word','Comprobar palabra')}</button>
    </form>}
    <p role="status" className={message?'error-text':'success-text'}>{closed?t('The word was','La palabra era')+' '+clue.word.toUpperCase():message}</p>
    {closed && <div><button className="btn primary" type="button" onClick={()=>onFinish(solved?(7-guesses.length)*100:0,
      (solved ? String(guesses.length) : '—')+'/6')}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}

export function Hangman({ locale, seed, difficulty, onFinish }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const pool=answerWords(locale).filter(({word})=>difficulty==='easy'?word.length<=5:difficulty==='hard'?word.length>=6:true);
  const clue=pool[modulo(seed,pool.length)];
  const answer=normalizeWord(clue.word,locale).toUpperCase();
  const [letters,setLetters]=useState<string[]>([]);
  const [message,setMessage]=useState('');
  const keys=locale==='es'?alphabet.slice(0,14)+'Ñ'+alphabet.slice(14):alphabet;
  const max=difficulty==='hard'?4:6;
  const errors=letters.filter((letter)=>!answer.includes(letter)).length;
  const won=[...answer].every((letter)=>letters.includes(letter));
  const done=won||errors===max;
  function choose(letter:string){
    if(done||letters.includes(letter))return;
    setLetters(current=>current.includes(letter)?current:[...current,letter]);
    setMessage(answer.includes(letter)?t('Letter found: ','Letra encontrada: ')+letter:
      t('Not in the word: ','No aparece en la palabra: ')+letter);
  }
  function keyboard(event:KeyboardEvent<HTMLDivElement>){
    if(event.ctrlKey||event.metaKey||event.altKey||event.repeat||event.nativeEvent.isComposing)return;
    const letter=normalizeWord(event.key,locale).toUpperCase();
    if(letter.length!==1||!keys.includes(letter))return;
    event.preventDefault();
    choose(letter);
  }
  return <div className="exercise">
    <h2>{clue.category[locale]}</h2>
    <span className="counter">{t('Lights left','Luces restantes')} {max-errors} / {max}</span>
    <div className="lanterns" aria-hidden="true">{Array.from({length:max},(_,i)=><Lightbulb key={i} size={24} fill={i<max-errors?'#ffd079':'none'} />)}</div>
    <div className="tile-grid" style={{gridTemplateColumns:'repeat('+answer.length+',1fr)'}}>
      {[...answer].map((letter,index)=><span key={index} className="tile">{letters.includes(letter)||done?clue.word[index].toUpperCase():'_'}</span>)}
    </div>
    <div className="controls keyboard" role="group" aria-label={t('Letter keyboard','Teclado de letras')} onKeyDown={keyboard}>
      {[...keys].map((letter)=><button key={letter} type="button" aria-disabled={done||letters.includes(letter)}
        onClick={()=>choose(letter)}>{letter}</button>)}</div>
    <p role="status">{done?(won?t('Word solved.','Palabra resuelta.'):t('The word was: ','La palabra era: ')+clue.word.toUpperCase()):message}</p>
    {done&&<div><button className="btn primary" type="button" onClick={()=>onFinish(won?(max-errors)*100:0)}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}

export function WordSearch({ locale, seed, difficulty, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='easy'?7:difficulty==='hard'?11:9;
  const words=wordTrails[locale][modulo(seed,wordTrails[locale].length)].slice(0,difficulty==='easy'?4:6);
  const {tiles}=useMemo(()=>makeWordSearch(wordTrails[locale][modulo(seed,wordTrails[locale].length)].slice(0,difficulty==='easy'?4:6),size,seed),[locale,size,seed,difficulty]);
  const [start,setStart]=useState<number>();
  const [focused,setFocused]=useState(0);
  const tileRefs=useRef<Array<HTMLButtonElement|null>>([]);
  const [found,setFound]=useState<Record<string,number[]>>({});
  const [message,setMessage]=useState('');
  const count=Object.keys(found).length;
  const complete=count===words.length;
  const highlighted=new Set(Object.values(found).flat());
  function pick(position:number) {
    if(complete) return;
    if(start===position){clearSelection();return;}
    if(start===undefined){setStart(position);setMessage(t('First letter selected. Pick the other end.','Primera letra seleccionada. Elige el otro extremo.'));return;}
    const line=pathBetween(start,position,size);
    const spelled=line.map((i)=>tiles[i]).join('');
    const word=words.find((entry)=>entry===spelled||entry===[...spelled].reverse().join(''));
    if(word&&!found[word]){
      setFound({...found,[word]:line});
      setMessage(t('Word found: ','Palabra encontrada: ')+word+' · '+(count+1)+'/'+words.length);
    }else setMessage(t('Select the endpoints of a remaining word.','Selecciona los dos extremos de una palabra pendiente.'));
    setStart(undefined);
  }
  function clearSelection(){
    setStart(undefined);
    setMessage(t('Selection cleared.','Selección borrada.'));
  }
  function navigate(event:KeyboardEvent<HTMLButtonElement>,index:number){
    const row=Math.floor(index/size), col=index%size;
    const next=event.key==='ArrowLeft'&&col>0?index-1:event.key==='ArrowRight'&&col<size-1?index+1:
      event.key==='ArrowUp'&&row>0?index-size:event.key==='ArrowDown'&&row<size-1?index+size:index;
    if(event.key==='Escape'&&start!==undefined){event.preventDefault();clearSelection();}
    else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)){
      event.preventDefault();
      tileRefs.current[next]?.focus();
    }
  }
  return <div className="exercise">
    <h2>{t('Follow the letters','Sigue las letras')}</h2>
    <p className="muted">{t('Pick both ends of a word. Found:','Elige los dos extremos de una palabra. Encontradas:')} {count}/{words.length}</p>
    <div className="row">{words.map((word)=><span key={word} className={'tag '+(found[word]?'success-text':'')}>{found[word]?'✓ ':''}{word}</span>)}</div>
    <div className="tile-grid" role="group" aria-label={t('Letter grid','Cuadrícula de letras')}
      style={{gridTemplateColumns:'repeat('+size+',minmax(0,1fr))',gap:size===11?2:4}}>
      {tiles.map((letter,index)=><button key={index} className={'tile '+(highlighted.has(index)?'right ':'')+(index===start?'selected':'')}
        style={{padding:0,fontSize:size===11?'clamp(12px,4vw,25px)':undefined}}
        ref={node=>{tileRefs.current[index]=node;}} tabIndex={index===focused?0:-1}
        aria-label={letter+' · '+(Math.floor(index/size)+1)+', '+(index%size+1)+(highlighted.has(index)?' · '+t('found','encontrada'):'')}
        aria-pressed={index===start} type="button" onFocus={()=>setFocused(index)}
        onKeyDown={event=>navigate(event,index)} onClick={()=>pick(index)}>{letter}</button>)}</div>
    <p role="status">{message}</p>
    <div className="row">
      <button className="btn primary" type="button" onClick={()=>onFinish(count*100)}>
        {complete?t('See results','Ver resultados'):t('End run','Terminar partida')}</button>
      {start!==undefined&&<button className="btn secondary" type="button" onClick={clearSelection}>{t('Clear selection','Borrar selección')}</button>}
    </div>
    {difficulty==='easy'&&<small className="muted">{t('Some words run backwards.','Algunas palabras se leen al revés.')}</small>}
  </div>;
}

export function Crossword({ locale, seed, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const crossword=crosswords[locale][modulo(seed,crosswords[locale].length)];
  const {across,down,acrossClue,downClue}=crossword;
  const intersection=[...across].findIndex((letter)=>down.includes(letter));
  const acrossRow=down.indexOf(across[intersection]);
  const cells=Array.from({length:across.length*down.length},(_,position)=>{
    const x=position%across.length,y=Math.floor(position/across.length);
    return y===acrossRow?across[x]:x===intersection?down[y]:'';
  });
  const horizontal=Array.from({length:across.length},(_,i)=>acrossRow*across.length+i);
  const vertical=Array.from({length:down.length},(_,i)=>intersection+i*across.length);
  type Direction='across'|'down';
  const [direction,setDirection]=useState<Direction>('across');
  const [values,setValues]=useState<Record<number,string>>({});
  const [message,setMessage]=useState('');
  const [solved,setSolved]=useState(false);
  const inputs=useRef<Array<HTMLInputElement|null>>([]);
  const route=direction==='across'?horizontal:vertical;
  function setClue(next:Direction){
    setDirection(next);
    const path=next==='across'?horizontal:vertical;
    inputs.current[path.find(i=>!values[i])??path[0]]?.focus();
  }
  function focusSquare(index:number){
    const sideways=horizontal.includes(index), downward=vertical.includes(index);
    if(sideways!==downward)setDirection(sideways?'across':'down');
    inputs.current[index]?.select();
  }
  function fill(index:number,raw:string){
    const text=normalizeWord(raw,locale).toUpperCase().replace(/[^\p{L}]/gu,'');
    if(raw&&!text){
      const field=inputs.current[index];
      if(field)field.value=values[index]??'';
      return;
    }
    const path=route.includes(index)?route:horizontal.includes(index)?horizontal:vertical;
    const at=path.indexOf(index);
    setValues(current=>{
      if(!text)return {...current,[index]:''};
      return {...current,...Object.fromEntries(path.slice(at,at+text.length).map((position,i)=>[position,text[i]]))};
    });
    setMessage('');
    if(text&&path[at+text.length]!==undefined)inputs.current[path[at+text.length]]?.focus();
  }
  function move(event:KeyboardEvent<HTMLInputElement>,index:number){
    if(event.nativeEvent.isComposing)return;
    const step=event.key==='ArrowLeft'?-1:event.key==='ArrowRight'?1:
      event.key==='ArrowUp'?-across.length:event.key==='ArrowDown'?across.length:0;
    if(step){
      event.preventDefault();
      const next=index+step;
      if(cells[next]&&(Math.abs(step)!==1||Math.floor(index/across.length)===Math.floor(next/across.length))){
        setDirection(Math.abs(step)===1?'across':'down');
        inputs.current[next]?.focus();
      }
    }else if(event.key==='Backspace'&&!values[index]){
      const prev=route[route.indexOf(index)-1];
      if(prev!==undefined){
        event.preventDefault();
        setValues(current=>({...current,[prev]:''}));
        setMessage('');
        inputs.current[prev]?.focus();
      }
    }
  }
  function check(){
    const empty=cells.filter((letter,i)=>letter&&!values[i]).length;
    if(empty){
      setMessage(t('Blank squares left: ','Casillas vacías: ')+empty+'. '+t('Fill them and try again.','Complétalas y vuelve a intentarlo.'));
      inputs.current[route.find(i=>!values[i])??cells.findIndex((letter,i)=>!!letter&&!values[i])]?.focus();
      return;
    }
    const correct=cells.every((letter,i)=>!letter||values[i]===letter);
    setSolved(correct);
    setMessage(correct?t('Every letter fits.','Todas las letras encajan.'):t('Check the crossing and try again.','Revisa el cruce y vuelve a intentarlo.'));
  }
  return <div className="exercise">
    <h2>{t('Two words, one crossing','Dos palabras, un cruce')}</h2>
    <div className="row" role="group" aria-label={t('Clue direction','Dirección de la pista')}>
      <button className={'btn '+(direction==='across'?'primary':'secondary')} type="button" aria-pressed={direction==='across'}
        disabled={solved} onClick={()=>setClue('across')}>{t('Across','Horizontal')}</button>
      <button className={'btn '+(direction==='down'?'primary':'secondary')} type="button" aria-pressed={direction==='down'}
        disabled={solved} onClick={()=>setClue('down')}>{t('Down','Vertical')}</button>
    </div>
    <p><b>{t('Across','Horizontal')}</b> {acrossClue} ({across.length})</p>
    <p><b>{t('Down','Vertical')}</b> {downClue} ({down.length})</p>
    <form className="form-stack" onSubmit={event=>{event.preventDefault();if(solved)onFinish(100);else check();}}>
      <div className="tile-grid cross-grid" style={{gridTemplateColumns:'repeat('+across.length+',minmax(0,1fr))'}}>
        {cells.map((letter,i)=>letter?
          <input key={i} className={'tile '+(solved?'right':route.includes(i)?'selected':'')} type="text" value={values[i]??''}
            ref={node=>{inputs.current[i]=node;}} autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={1}
            aria-label={t('Letter','Letra')+' '+(Math.floor(i/across.length)+1)+', '+(i%across.length+1)}
            onFocus={()=>focusSquare(i)} onClick={event=>event.currentTarget.select()}
            onInput={event=>fill(i,event.currentTarget.value)} onKeyDown={event=>move(event,i)}
            onPaste={event=>{event.preventDefault();fill(i,event.clipboardData.getData('text'));}} disabled={solved}/>:<span key={i}/>)}
      </div>
      <p role="status">{message}</p>
      <div><button className="btn primary" type="submit">{solved?t('See results','Ver resultados'):t('Check letters','Comprobar letras')}</button></div>
    </form>
  </div>;
}

export function SevenLetters({ locale, seed, difficulty, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const options=forges[locale];
  const letters=options[modulo(seed,options.length)];
  const [value,setValue]=useState('');
  const [words,setWords]=useState<string[]>([]);
  const [message,setMessage]=useState('');
  const goal=difficulty==='easy'?4:difficulty==='hard'?10:7;
  const score=words.reduce((total,word)=>total+word.length*10+(new Set(word).size===7?50:0),0);
  function edit(next:string){
    setValue(next.slice(0,20));
    setMessage('');
  }
  function submit(){
    if(!value.trim()){setMessage(t('Enter a word with at least four letters.','Escribe una palabra de al menos cuatro letras.'));return;}
    const word=normalizeWord(value,locale).toUpperCase();
    if(word.length<4||!word.includes(letters[0])||[...word].some((letter)=>!letters.includes(letter))){
      setMessage(t('Use at least four letters from the set, including the center letter.','Usa al menos cuatro letras del conjunto, incluida la central.'));
    }else if(!dictionaries[locale].has(word.toLowerCase()))setMessage(t('This word is outside the game dictionary.','La palabra no está en el diccionario del juego.'));
    else if(words.includes(word))setMessage(t('Already found.','Ya encontrada.'));
    else{setWords([...words,word]);setMessage(t('Word accepted.','Palabra aceptada.'));setValue('');}
  }
  return <div className="exercise">
    <h2>{t('Build words','Forma palabras')}</h2>
    <span className="counter">{words.length} / {goal} · {score} pts</span>
    <div className="controls">{[...letters].map((letter,i)=><button key={letter} className={i===0?'required-letter':''} type="button"
      aria-label={i===0?t('Required letter','Letra obligatoria')+' '+letter:letter} onClick={()=>edit(value+letter)}>{letter}</button>)}
      {value.length>0&&<button type="button" aria-label={t('Delete last letter','Borrar última letra')}
        onClick={()=>edit(value.slice(0,-1))}>⌫</button>}</div>
    <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Your word','Tu palabra')}<input value={value} maxLength={20} autoComplete="off" autoCapitalize="none" spellCheck={false} onChange={(event)=>edit(event.target.value)}/></label>
      <div className="row"><button className="btn primary" type="submit">{t('Add word','Añadir palabra')}</button>
        <button className="btn secondary" type="button" onClick={()=>onFinish(score)}>{words.length>=goal?t('See results','Ver resultados'):t('End run','Terminar partida')}</button></div>
    </form>
    <p role="status">{message}</p>{words.length>0&&<p>{words.join(' · ')}</p>}
  </div>;
}
