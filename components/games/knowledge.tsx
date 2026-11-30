'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import { Check, ChevronRight, Lightbulb, X } from 'lucide-react';
import { say } from '@/lib/i18n';
import { comparisons, questions, timelines, written } from '@/lib/games/questions';
import { clubs, footballers, type ClubId } from '@/lib/games/football';
import { countries } from '@/lib/games/geography';
import { modulo, normalize, random, shuffled } from '@/lib/games/random';
import { roundsByDifficulty, type RunProps } from './types';
import paths from '@/lib/games/world-map.json';

export function Quiz(run: RunProps) {
  const { game, locale, seed, day, difficulty, onFinish } = run;
  const t = (en: string, es: string) => say(locale,en,es);
  const list = useMemo(() => questions(game.id,random(seed),roundsByDifficulty[difficulty],day,difficulty),[game.id,seed,difficulty,day]);
  const [index,setIndex] = useState(0);
  const [selected,setSelected] = useState<number>();
  const [score,setScore] = useState(0);
  const [lifeline,setLifeline] = useState<number>();
  const [removed,setRemoved] = useState<number>();
  const question = list[index];
  function answer(choice: number) {
    if (selected !== undefined) return;
    setSelected(choice);
    if (choice === question.correct) setScore(score + 100);
  }
  function next() {
    if (index === list.length - 1) onFinish(score, t('Correct answers','Aciertos') + ' · ' + score / 100 + '/' + list.length);
    else { setIndex(index+1); setSelected(undefined); setRemoved(undefined); }
  }
  return <div className="exercise">
    <span className="counter">{t('Round','Ronda')} {index+1} / {list.length}</span>
    <h2>{question.prompt[locale]}</h2>
    {question.visual && <div className="engine-feature"><Image src={question.visual} alt={game.id==='flag-master' ? t('Mystery flag','Bandera misteriosa') : t('Mystery country outline','Silueta misteriosa')} width={224} height={126} unoptimized /></div>}
    <div className="options-grid">{question.choices.map((choice, choiceIndex) => {
      const right = selected !== undefined && question.correct === choiceIndex;
      const wrong = selected === choiceIndex && !right;
      return <button className={'option' + (right ? ' right' : wrong ? ' wrong' : '')} type="button" key={choiceIndex}
        hidden={removed === choiceIndex} onClick={() => answer(choiceIndex)} disabled={selected !== undefined}>{right && <Check size={17}/>} {wrong && <X size={17}/>} {choice[locale]}</button>;
    })}</div>
    {game.id==='knowledge-battle' && difficulty!=='hard' && lifeline === undefined && selected === undefined &&
      <div><button type="button" className="btn secondary" onClick={() => {setLifeline(index); setRemoved(question.choices.findIndex((_,i)=>i!==question.correct));}}><Lightbulb size={16}/>{t('Use lifeline','Usar comodín')}</button></div>}
    <div className="feedback" aria-live="polite">{selected !== undefined && <>
      <strong className={selected === question.correct ? 'success-text' : 'error-text'}>{selected === question.correct ? t('Correct','Correcto') : t('Incorrect','Incorrecto')}</strong>
      {selected !== question.correct && <p>{t('Correct answer','Respuesta correcta')} <strong>{question.choices[question.correct][locale]}</strong></p>}
      <p>{question.explanation[locale]} {question.source && <a className="text-link" href={question.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a>}</p>
    </>}</div>
    {selected !== undefined && <div><button className="btn primary" type="button" onClick={next}>{index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button></div>}
  </div>;
}

export function WrittenGame({ game, locale, seed, day, difficulty, endless, onFinish }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const [index,setIndex] = useState(0);
  const [value,setValue] = useState('');
  const [hints,setHints] = useState(0);
  const [feedback,setFeedback] = useState<'none'|'correct'|'miss'|'skipped'>('none');
  const [tries,setTries] = useState(0);
  const [score,setScore] = useState(0);
  const size=endless?footballers.length:roundsByDifficulty[difficulty];
  const cycle=Math.floor(index/size);
  const list=useMemo(()=>written(game.id,random(seed+cycle),size,day),[game.id,seed,cycle,size,day]);
  const question=list[index%size];
  const closed = feedback==='correct' || feedback==='skipped';
  function submit() {
    if (!value.trim() || closed) return;
    const guess = normalize(value);
    const correct = [...Object.values(question.answer), ...question.aliases].some((name)=>normalize(name)===guess);
    if (correct) {
      setFeedback('correct');
      setScore(score + Math.max(20,100-hints*20-tries*15));
    } else {
      setTries(tries+1);
      setFeedback(tries>=2 ? 'skipped' : 'miss');
      setValue('');
    }
  }
  function next() {
    if (!endless&&index+1 === list.length) onFinish(score);
    else { setIndex(index+1); setValue(''); setHints(0); setFeedback('none'); setTries(0); }
  }
  return <div className="exercise">
    <span className="counter">{t('Round','Ronda')} {index+1}{!endless&&' / '+list.length} · {score} pts</span>
    <h2>{t(game.category==='sports' ? 'Name the footballer' : 'Name the film',game.category==='sports' ? 'Identifica al futbolista' : 'Identifica la película')}</h2>
    <p>{question.prompt[locale]}</p>
    {hints > 0 && <ol className="link-list">{question.hints.slice(0,hints).map((hint,index)=><li key={index}><Lightbulb size={14} style={{display:'inline'}}/> {hint[locale]}</li>)}</ol>}
    {!closed && <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Your answer','Tu respuesta')}<input value={value} maxLength={90} onChange={(event)=>setValue(event.target.value)} autoComplete="off" /></label>
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Submit','Comprobar')}</button>
        {hints < question.hints.length && <button className="btn secondary" type="button" onClick={()=>setHints(hints+1)}><Lightbulb size={16}/>{t('Hint','Pista')}</button>}
        <button className="btn secondary" type="button" onClick={()=>setFeedback('skipped')}>{t('Reveal','Mostrar')}</button></div>
    </form>}
    <p aria-live="polite" className="feedback">{feedback==='miss' ? t('Try another answer. Attempts left: ','Prueba otra respuesta. Intentos restantes: ')+(3-tries) :
      closed ? question.answer[locale] : ''}</p>
    {endless&&<div><button className="btn secondary" type="button" onClick={()=>onFinish(score)}>{t('End run','Terminar partida')}</button></div>}
    {closed && <div className="row">
      <button className="btn primary" type="button" onClick={next}>{!endless&&index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button>
      <a className="text-link" href={question.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a>
    </div>}
  </div>;
}

export function CompareGame({ game, locale, seed, difficulty, onFinish }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const list = useMemo(()=>comparisons(game.id,random(seed),roundsByDifficulty[difficulty]+2),[game.id,seed,difficulty]);
  const [index,setIndex] = useState(0);
  const [score,setScore] = useState(0);
  const [higher,setHigher] = useState<boolean>();
  const item = list[index];
  const reveal = higher !== undefined;
  const correct = higher === (item.z > item.a);
  const number = new Intl.NumberFormat(locale);
  return <div className="exercise">
    <span className="counter">{t('Round','Ronda')} {index+1} / {list.length}</span><h2>{item.unit[locale]}</h2>
    <div className="options-grid">
      <div className="stat"><span>{item.left[locale]}</span><strong>{number.format(item.a)}</strong></div>
      <div className="stat"><span>{item.right[locale]}</span><strong>{reveal ? number.format(item.z) : '?'}</strong></div>
    </div>
    <div className="row">{[true,false].map((value)=> <button key={String(value)} className="btn secondary" disabled={reveal} type="button" onClick={()=>{
      setHigher(value);
      if (value===(item.z>item.a)) setScore(score+100);
    }}>{value ? t('Higher','Mayor') : t('Lower','Menor')}</button>)}</div>
    {reveal && <div className="row"><p role="status" className={correct?'success-text':'error-text'}>{correct?t('Correct','Correcto'):t('Incorrect','Incorrecto')}</p>
      <a className="text-link" href={item.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a></div>}
    {reveal && <div><button className="btn primary" type="button" onClick={()=>{
      if (index+1===list.length) onFinish(score);
      else { setIndex(index+1);setHigher(undefined); }
    }}>{index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button></div>}
  </div>;
}

export function OrderGame({ locale, seed, difficulty, onFinish }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const list = useMemo(()=>shuffled(timelines[modulo(seed,timelines.length)],random(seed)).slice(0,
    difficulty==='easy' ? 4 : difficulty==='standard' ? 5 : 6),[seed,difficulty]);
  const [ordered,setOrdered] = useState<number[]>([]);
  const [checked,setChecked] = useState(false);
  const solution = [...list].sort((a,z)=>a.year-z.year);
  const score = ordered.filter((position,i)=>list[position]===solution[i]).length*100;
  return <div className="exercise">
    <h2>{t('Earliest to latest','De más antiguo a más reciente')}</h2>
    <div className="link-list">{list.map((entry,i)=><button className="option" type="button" key={entry.year} hidden={ordered.includes(i)}
      onClick={()=>setOrdered([...ordered,i])}>{entry.name[locale]}</button>)}</div>
    <div className="link-list">{ordered.map((position,i)=><button className={'option '+(checked ? list[position]===solution[i] ? 'right' : 'wrong' : '')}
      key={position} type="button" disabled={checked} onClick={()=>setOrdered(ordered.filter((index)=>index!==position))}>
      <b>{i+1}.</b> {list[position].name[locale]} {checked && ' · '+list[position].year}</button>)}</div>
    {checked && <p role="status">{t('Correct order','Orden correcto')} · {solution.map((entry)=>entry.year).join(' → ')}</p>}
    <div>{checked ? <button className="btn primary" onClick={()=>onFinish(score)}>{t('See results','Ver resultados')}</button> :
      <button className="btn primary" type="button" disabled={ordered.length!==list.length} onClick={()=>setChecked(true)}>{t('Check order','Comprobar orden')}</button>}</div>
  </div>;
}

const gridRows = ['bar','rma','juv'] as ClubId[];
const gridCols = ['inter','mil','mun'] as ClubId[];

export function FootballGrid({ locale, seed, difficulty, onFinish }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const size = difficulty==='easy' ? 2 : 3;
  const rows = useMemo(()=>shuffled(gridRows,random(seed)).slice(0,size),[size,seed]);
  const cols = useMemo(()=>shuffled(gridCols,random(seed+1)).slice(0,size),[size,seed]);
  const [cell,setCell] = useState(0);
  const [value,setValue] = useState('');
  const [accepted,setAccepted] = useState<Record<number,string>>({});
  const [failed,setFailed] = useState(0);
  const [message,setMessage] = useState('');
  const allowed = difficulty==='hard' ? 3 : 5;
  const complete = Object.keys(accepted).length===size**2 || failed>=allowed;
  function submit() {
    const guess = normalize(value);
    if (!guess || accepted[cell] || complete) return;
    const player = footballers.find((candidate)=>[candidate.name,...candidate.aliases].some((item)=>normalize(item)===guess));
    if (player && Object.values(accepted).includes(player.name)) {
      setMessage(t('That player is already in the grid.','Ese jugador ya está en la cuadrícula.'));
      return;
    }
    if (player?.clubs.includes(rows[Math.floor(cell/size)]) && player.clubs.includes(cols[cell%size])) {
      const next = { ...accepted, [cell]:player.name };
      setAccepted(next);
      const nextCell = Array.from({length:size**2},(_,i)=>i).find((position)=>!next[position]);
      if (nextCell !== undefined) setCell(nextCell);
      setMessage(t('Correct.','Correcto.'));
    } else { setFailed(failed+1); setMessage(t('No match in the current player list.','No hay coincidencia en la lista actual de jugadores.')); }
    setValue('');
  }
  return <div className="exercise">
    <h2>{t('Find the links','Encuentra los cruces')}</h2>
    <small className="counter">{t('Errors remaining','Fallos restantes')} {allowed-failed}</small>
    <div className="football-grid" style={{gridTemplateColumns:'repeat('+(size+1)+',minmax(0,1fr))'}}>
      <span/>{cols.map((club)=><strong key={club}>{clubs[club]}</strong>)}
      {rows.flatMap((club,r)=>[<strong key={club}>{clubs[club]}</strong>,
        ...cols.map((col,c)=>{const index=r*size+c;return <button key={club+col} type="button" className={'option '+(accepted[index]?'right':cell===index?'selected':'')} aria-pressed={cell===index} aria-label={clubs[club]+' × '+clubs[col]+(accepted[index]?' · '+accepted[index]:'')}
          disabled={Boolean(accepted[index])||complete} onClick={()=>setCell(index)}>{accepted[index]??'+'}</button>;})])}
    </div>
    {complete ? <div><button className="btn primary" type="button" onClick={()=>onFinish(Object.keys(accepted).length*100)}>{t('See results','Ver resultados')}</button></div> :
      <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
        <label className="field">{clubs[rows[Math.floor(cell/size)]]} × {clubs[cols[cell%size]]}
          <input value={value} maxLength={70} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/>
        </label>
        <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Check player','Comprobar jugador')}</button>
          <button className="btn secondary" type="button" onClick={()=>onFinish(Object.keys(accepted).length*100)}>{t('End run','Terminar partida')}</button></div>
      </form>}
    <p role="status">{message}</p>
  </div>;
}

export function MapGame({ locale, seed, difficulty, onFinish }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const rounds = useMemo(()=>{
    const rng = random(seed);
    return shuffled(countries,rng).slice(0,roundsByDifficulty[difficulty]).map((country)=>({
      country, options:shuffled([country,...shuffled(countries.filter((entry)=>entry!==country),rng).slice(0,3)],rng),
    }));
  },[seed,difficulty]);
  const [index,setIndex] = useState(0);
  const [picked,setPicked] = useState<string>();
  const [score,setScore] = useState(0);
  const round = rounds[index];
  const correct = picked===round.country.iso;
  const choose = (iso: string) => {
    if (picked || !round.options.some((item)=>item.iso===iso)) return;
    setPicked(iso);
    if (iso===round.country.iso) setScore(score+100);
  };
  return <div className="exercise">
    <span className="counter">{t('Round','Ronda')} {index+1} / {rounds.length}</span>
    <h2>{t('Find','Localiza')} {round.country.name[locale]}</h2>
    <svg className="map-svg" viewBox="0 0 720 312" role="img" aria-label={t('World map with candidate regions','Mapa mundial con regiones candidatas')}>
      {paths.map(([iso,d])=>{const matching=round.options.some((country)=>country.iso===iso.toLowerCase());
        return <path key={iso} d={d} fillRule="evenodd" onClick={()=>choose(iso.toLowerCase())}
          className={matching ? 'selectable' : ''} style={picked&&iso.toLowerCase()===round.country.iso ? {fill:'#5be3a6'} : undefined}/>;})}
      {round.options.map((item,i)=>{
        const path=paths.find(([iso])=>iso.toLowerCase()===item.iso)?.[1]??'';
        const [x,y]=path.slice(2).split(' ')[0].split(',').map(Number);
        return Number.isFinite(x)&&Number.isFinite(y)? <g key={item.iso} onClick={()=>choose(item.iso)} style={{cursor:'pointer'}}>
          <circle cx={x} cy={y} r="8" fill="#332168" stroke="#e2d7ff" strokeWidth="1"/>
          <text x={x} y={y+3} fill="white" fontSize="9" textAnchor="middle">{'ABCD'[i]}</text>
        </g> : null;
      })}
    </svg>
    <div className="row">{round.options.map((item,i)=><button key={item.iso} className="btn secondary" type="button" disabled={Boolean(picked)}
      onClick={()=>choose(item.iso)}>{'ABCD'[i]}</button>)}</div>
    {picked && <><p role="status" className={correct?'success-text':'error-text'}>{correct?t('Correct','Correcto'):t('The highlighted country is the answer.','El país resaltado es la respuesta.')}</p>
      <div><button className="btn primary" type="button" onClick={()=>{
        if(index+1===rounds.length) onFinish(score);
        else {setIndex(index+1);setPicked(undefined);}
      }}>{index+1===rounds.length?t('See results','Ver resultados'):t('Next round','Siguiente ronda')}</button></div></>}
  </div>;
}
