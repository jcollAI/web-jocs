'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { Check, ChevronRight, Lightbulb, X } from 'lucide-react';
import { say } from '@/lib/i18n';
import { comparisons, questions, timelines, written } from '@/lib/games/questions';
import { readQuizHistory, rememberQuizQuestion } from '@/lib/games/quiz-history';
import { footballers } from '@/lib/games/football';
import { footballersForScope,footballStatsForScope,type FootballScope } from '@/lib/games/quiz-football-scope';
import { countryInScope,timelineInScope } from '@/lib/games/quiz-topic-scope';
import { footballPeriodLabels, footballStatLabels, footballStats } from '@/lib/games/football-stats';
import { practiceCountries as countries } from '@/lib/games/geography';
import { modulo, normalize, random, shuffled } from '@/lib/games/random';
import { roundsByDifficulty, type RunProps } from './types';
import paths from '@/lib/games/world-map.json';
import { RouteBadges } from './club-badge';

function EmptyScope({locale}:{locale:RunProps['locale']}){
  return <p className="exercise" role="status">{say(locale,'No questions match this filter.','No hay preguntas para este filtro.')}</p>;
}

export function Quiz(run: RunProps) {
  const { game, locale, seed, day, difficulty, scope='all', onFinish, ranked, record } = run;
  const t = (en: string, es: string) => say(locale,en,es);
  // GameHost keys the engine by session, so this snapshot stays fixed while playing.
  const [list] = useState(() => questions(game.id,random(seed),roundsByDifficulty[difficulty],day,difficulty,
    day===undefined && !ranked ? readQuizHistory(game.id,difficulty) : [],scope));
  const [index,setIndex] = useState(0);
  const [selected,setSelected] = useState<number>();
  const [score,setScore] = useState(0);
  const [lifeline,setLifeline] = useState<number>();
  const [removed,setRemoved] = useState<number>();
  const question = list[index];
  useEffect(() => {
    if(day===undefined&&question)rememberQuizQuestion(game.id,difficulty,question.id);
  },[day,difficulty,game.id,question]);
  if(!question)return <EmptyScope locale={locale}/>;
  function answer(choice: number) {
    if (selected !== undefined || choice===removed) return;
    record?.('answer',choice);
    setSelected(choice);
    if (choice === question.correct) setScore(score + 100);
  }
  function next() {
    if(selected===undefined)return;
    record?.('next');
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
      <div><button type="button" className="btn secondary" onClick={() => {record?.('lifeline');setLifeline(index); setRemoved(question.choices.findIndex((_,i)=>i!==question.correct));}}><Lightbulb size={16}/>{t('Use lifeline','Usar comodín')}</button></div>}
    <div className="feedback" aria-live="polite">{selected !== undefined && <>
      <strong className={selected === question.correct ? 'success-text' : 'error-text'}>{selected === question.correct ? t('Correct','Correcto') : t('Incorrect','Incorrecto')}</strong>
      {selected !== question.correct && <p>{t('Correct answer','Respuesta correcta')} <strong>{question.choices[question.correct][locale]}</strong></p>}
      <p>{question.explanation[locale]} {question.source && <a className="text-link" href={question.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a>}</p>
    </>}</div>
    {selected !== undefined && <div><button className="btn primary" type="button" onClick={next}>{index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button></div>}
  </div>;
}

export function WrittenGame({ game, locale, seed, day, difficulty, scope='all', endless, onFinish, record }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const [index,setIndex] = useState(0);
  const [value,setValue] = useState('');
  const [hints,setHints] = useState(0);
  const [feedback,setFeedback] = useState<'none'|'correct'|'miss'|'skipped'>('none');
  const [tries,setTries] = useState(0);
  const [score,setScore] = useState(0);
  const size=endless?Math.max(1,(day===undefined?
    footballersForScope(scope as FootballScope):footballers).length):roundsByDifficulty[difficulty];
  const cycle=Math.floor(index/size);
  const list=useMemo(()=>written(game.id,random(seed+cycle),size,day,scope),[game.id,seed,cycle,size,day,scope]);
  const question=list[index%size];
  if(!question)return <EmptyScope locale={locale}/>;
  const closed = feedback==='correct' || feedback==='skipped';
  function submit() {
    if (!value.trim() || closed) return;
    record?.('answer',value);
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
    if(!closed)return;
    record?.('next');
    if (!endless&&index+1 === list.length) onFinish(score);
    else { setIndex(index+1); setValue(''); setHints(0); setFeedback('none'); setTries(0); }
  }
  return <div className="exercise">
    <span className="counter">{t('Round','Ronda')} {index+1}{!endless&&' / '+list.length} · {score} pts</span>
    <h2>{t(game.category==='sports' ? 'Name the footballer' : 'Name the film',game.category==='sports' ? 'Identifica al futbolista' : 'Identifica la película')}</h2>
    {question.route?<RouteBadges route={question.route} label={t('Club shields in order','Escudos de clubes en orden')}/>:
      question.initialClues?<ol className="initial-clues">{question.initialClues.map((clue)=><li key={clue.en}>{clue[locale]}</li>)}</ol>:<p>{question.prompt[locale]}</p>}
    {hints > 0 && <ol className="link-list">{question.hints.slice(0,hints).map((hint,index)=><li key={index}><Lightbulb size={14} style={{display:'inline'}}/> {hint[locale]}</li>)}</ol>}
    {!closed && <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Your answer','Tu respuesta')}<input value={value} maxLength={90} onChange={(event)=>setValue(event.target.value)} autoComplete="off" /></label>
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Submit','Comprobar')}</button>
        {hints < question.hints.length && <button className="btn secondary" type="button" onClick={()=>{record?.('hint');setHints(hints+1);}}><Lightbulb size={16}/>{t('Hint','Pista')}</button>}
        <button className="btn secondary" type="button" onClick={()=>{record?.('reveal');setFeedback('skipped');}}>{t('Reveal','Mostrar')}</button></div>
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

export function CompareGame({ game, locale, seed, difficulty, scope='all', onFinish, record }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const [stat,setStat]=useState<keyof typeof footballStatLabels>('all');
  const [period,setPeriod]=useState<keyof typeof footballPeriodLabels>('all');
  const football=game.id==='football-higher-lower';
  const statSets=football&&scope!=='all'?footballStatsForScope(scope as FootballScope):footballStats;
  const periods=(Object.keys(footballPeriodLabels) as (keyof typeof footballPeriodLabels)[])
    .filter((value)=>value==='all'||statSets.some((set)=>set.period===value&&(stat==='all'||set.stat===stat)));
  const list = useMemo(()=>comparisons(game.id,random(seed),roundsByDifficulty[difficulty]+2,{stat,period},scope),[game.id,seed,difficulty,stat,period,scope]);
  const [index,setIndex] = useState(0);
  const [score,setScore] = useState(0);
  const [higher,setHigher] = useState<boolean>();
  const item = list[index];
  if(!item)return <EmptyScope locale={locale}/>;
  const reveal = higher !== undefined;
  const correct = higher === (item.z > item.a);
  const number = new Intl.NumberFormat(locale);
  return <div className="exercise">
    <span className="counter">{t('Round','Ronda')} {index+1} / {list.length}</span><h2>{item.unit[locale]}</h2>
    {football&&index===0&&!reveal&&<div className="row compare-filters">
      <label className="field">{t('Statistic','Estadística')}<select value={stat} onChange={(e)=>{record?.('stat',e.target.value);setStat(e.target.value as typeof stat);setPeriod('all');}}>
        {(Object.keys(footballStatLabels) as (keyof typeof footballStatLabels)[]).filter(value=>value==='all'||statSets.some(set=>set.stat===value)).map((value)=><option key={value} value={value}>{footballStatLabels[value][locale]}</option>)}
      </select></label>
      <label className="field">{t('Period','Periodo')}<select value={period} onChange={(e)=>{record?.('period',e.target.value);setPeriod(e.target.value as typeof period);}}>
        {periods.map((value)=><option key={value} value={value}>{footballPeriodLabels[value][locale]}</option>)}
      </select></label>
    </div>}
    <div className="options-grid">
      <div className="stat"><span>{item.left[locale]}</span><strong>{number.format(item.a)}</strong></div>
      <div className="stat"><span>{item.right[locale]}</span><strong>{reveal ? number.format(item.z) : '?'}</strong></div>
    </div>
    <div className="row">{[true,false].map((value)=> <button key={String(value)} className="btn secondary" disabled={reveal} type="button" onClick={()=>{
      if(reveal)return;
      record?.('compare',value);
      setHigher(value);
      if (value===(item.z>item.a)) setScore(score+100);
    }}>{value ? t('Higher','Mayor') : t('Lower','Menor')}</button>)}</div>
    {reveal && <div className="row"><p role="status" className={correct?'success-text':'error-text'}>{correct?t('Correct','Correcto'):t('Incorrect','Incorrecto')}</p>
      <a className="text-link" href={item.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a></div>}
    {reveal && <div><button className="btn primary" type="button" onClick={()=>{
      record?.('next');
      if (index+1===list.length) onFinish(score);
      else { setIndex(index+1);setHigher(undefined); }
    }}>{index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button></div>}
  </div>;
}

export function OrderGame({ locale, seed, difficulty, scope='all', onFinish, record }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const list = useMemo(()=>{
    const eligible=scope==='all'?timelines:timelines.filter(round=>timelineInScope(round,scope));
    return eligible.length?shuffled(eligible[modulo(seed,eligible.length)],random(seed)).slice(0,
      difficulty==='easy' ? 4 : difficulty==='standard' ? 5 : 6):[];
  },[seed,difficulty,scope]);
  const [ordered,setOrdered] = useState<number[]>([]);
  const [checked,setChecked] = useState(false);
  if(!list.length)return <EmptyScope locale={locale}/>;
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
    <div>{checked ? <button className="btn primary" onClick={()=>{record?.('next');onFinish(score);}}>{t('See results','Ver resultados')}</button> :
      <button className="btn primary" type="button" disabled={ordered.length!==list.length} onClick={()=>{if(checked||ordered.length!==list.length)return;record?.('order',ordered);setChecked(true);}}>{t('Check order','Comprobar orden')}</button>}</div>
  </div>;
}

export function MapGame({ locale, seed, difficulty, scope='all', onFinish, record }: RunProps) {
  const t = (en: string, es: string) => say(locale,en,es);
  const rounds = useMemo(()=>{
    const rng = random(seed);
    const eligible=scope==='all'?countries:countries.filter(country=>countryInScope(country.iso,scope));
    return shuffled(eligible,rng).slice(0,roundsByDifficulty[difficulty]).map((country)=>({
      country, options:shuffled([country,...shuffled(eligible.filter((entry)=>entry!==country),rng).slice(0,3)],rng),
    }));
  },[seed,difficulty,scope]);
  const [index,setIndex] = useState(0);
  const [picked,setPicked] = useState<string>();
  const [score,setScore] = useState(0);
  const round = rounds[index];
  if(!round)return <EmptyScope locale={locale}/>;
  const correct = picked===round.country.iso;
  const choose = (iso: string) => {
    if (picked || !round.options.some((item)=>item.iso===iso)) return;
    record?.('answer',iso);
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
        record?.('next');
        if(index+1===rounds.length) onFinish(score);
        else {setIndex(index+1);setPicked(undefined);}
      }}>{index+1===rounds.length?t('See results','Ver resultados'):t('Next round','Siguiente ronda')}</button></div></>}
  </div>;
}
