'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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
  const { game, locale, seed, day, difficulty, scope='all', onFinish } = run;
  const t = (en: string, es: string) => say(locale,en,es);
  // GameHost keys the engine by session, so this snapshot stays fixed while playing.
  const [list] = useState(() => questions(game.id,random(seed),roundsByDifficulty[difficulty],day,difficulty,
    day===undefined ? readQuizHistory(game.id,difficulty) : [],scope));
  const [index,setIndex] = useState(0);
  const [selected,setSelected] = useState<number>();
  const [score,setScore] = useState(0);
  const [lifeline,setLifeline] = useState<number>();
  const [removed,setRemoved] = useState<number>();
  const question = list[index];
  const promptRef=useRef<HTMLHeadingElement>(null);
  const feedbackRef=useRef<HTMLDivElement>(null);
  const keyboardAction=useRef(false);
  useEffect(()=>{
    if(!keyboardAction.current)return;
    keyboardAction.current=false;
    (selected===undefined?promptRef.current:feedbackRef.current)?.focus();
  },[index,selected]);
  useEffect(() => {
    if(day===undefined&&question)rememberQuizQuestion(game.id,difficulty,question.id);
  },[day,difficulty,game.id,question]);
  if(!question)return <EmptyScope locale={locale}/>;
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
    <h2 ref={promptRef} tabIndex={-1}>{question.prompt[locale]}</h2>
    {question.visual && <div className="engine-feature"><Image src={question.visual} alt={game.id==='flag-master' ? t('Mystery flag','Bandera misteriosa') : t('Mystery country outline','Silueta misteriosa')} width={224} height={126} unoptimized /></div>}
    <div className="options-grid">{question.choices.map((choice, choiceIndex) => {
      const right = selected !== undefined && question.correct === choiceIndex;
      const wrong = selected === choiceIndex && !right;
      return <button className={'option' + (right ? ' right' : wrong ? ' wrong' : '')} type="button" key={choiceIndex}
        hidden={removed === choiceIndex} onClick={(event) => {keyboardAction.current=event.detail===0;answer(choiceIndex);}} disabled={selected !== undefined}>{right && <Check size={17}/>} {wrong && <X size={17}/>} {choice[locale]}</button>;
    })}</div>
    {game.id==='knowledge-battle' && difficulty!=='hard' && lifeline === undefined && selected === undefined &&
      <div><button type="button" className="btn secondary" onClick={() => {setLifeline(index); setRemoved(question.choices.findIndex((_,i)=>i!==question.correct));}}><Lightbulb size={16}/>{t('Use lifeline','Usar comodín')}</button></div>}
    <div className="feedback" aria-live="polite" ref={feedbackRef} tabIndex={-1}>{selected !== undefined && <>
      <strong className={selected === question.correct ? 'success-text' : 'error-text'}>{selected === question.correct ? t('Correct','Correcto') : t('Incorrect','Incorrecto')}</strong>
      {selected !== question.correct && <p>{t('Correct answer','Respuesta correcta')} <strong>{question.choices[question.correct][locale]}</strong></p>}
      <p>{question.explanation[locale]} {question.source && <a className="text-link" href={question.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a>}</p>
    </>}</div>
    {selected !== undefined && <div><button className="btn primary" type="button" onClick={(event)=>{keyboardAction.current=event.detail===0;next();}}>{index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button></div>}
  </div>;
}

export function WrittenGame({ game, locale, seed, day, difficulty, scope='all', endless, onFinish }: RunProps) {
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
    {question.route?<RouteBadges route={question.route} label={t('Club shields in order','Escudos de clubes en orden')}/>:
      question.initialClues?<ol className="initial-clues">{question.initialClues.map((clue)=><li key={clue.en}>{clue[locale]}</li>)}</ol>:<p>{question.prompt[locale]}</p>}
    {hints > 0 && <ol className="link-list">{question.hints.slice(0,hints).map((hint,index)=><li key={index}><Lightbulb size={14} style={{display:'inline'}}/> {hint[locale]}</li>)}</ol>}
    {!closed && <form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Your answer','Tu respuesta')}<input value={value} maxLength={90} onChange={(event)=>setValue(event.target.value)} autoComplete="off" /></label>
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Submit','Comprobar')}</button>
        {hints < question.hints.length && <button className="btn secondary" type="button" onClick={()=>setHints(hints+1)}><Lightbulb size={16}/>{t('Hint','Pista')}</button>}
        <button className="btn secondary" type="button" onClick={()=>setFeedback('skipped')}>{t('Reveal','Mostrar')}</button></div>
    </form>}
    <p aria-live="polite" className="feedback">{feedback==='miss' ? t('Try another answer. Attempts left: ','Prueba otra respuesta. Intentos restantes: ')+(3-tries) :
      closed ? (feedback==='correct' ? t('Correct! ','¡Correcto! ') : t('Answer: ','Respuesta: '))+question.answer[locale] : ''}</p>
    {endless&&<div><button className="btn secondary" type="button" onClick={()=>onFinish(score)}>{t('End run','Terminar partida')}</button></div>}
    {closed && <div className="row">
      <button className="btn primary" type="button" onClick={next}>{!endless&&index+1===list.length ? t('See results','Ver resultados') : t('Next round','Siguiente ronda')}<ChevronRight size={18}/></button>
      <a className="text-link" href={question.source} target="_blank" rel="noreferrer">{t('Source','Fuente')}</a>
    </div>}
  </div>;
}

export function CompareGame({ game, locale, seed, difficulty, scope='all', onFinish }: RunProps) {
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
      <label className="field">{t('Statistic','Estadística')}<select value={stat} onChange={(e)=>{setStat(e.target.value as typeof stat);setPeriod('all');}}>
        {(Object.keys(footballStatLabels) as (keyof typeof footballStatLabels)[]).filter(value=>value==='all'||statSets.some(set=>set.stat===value)).map((value)=><option key={value} value={value}>{footballStatLabels[value][locale]}</option>)}
      </select></label>
      <label className="field">{t('Period','Periodo')}<select value={period} onChange={(e)=>setPeriod(e.target.value as typeof period)}>
        {periods.map((value)=><option key={value} value={value}>{footballPeriodLabels[value][locale]}</option>)}
      </select></label>
    </div>}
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

export function OrderGame({ locale, seed, difficulty, scope='all', onFinish }: RunProps) {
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
    <p>{t('Select events to place them. Select one again to remove it from your order.','Pulsa los sucesos para colocarlos. Pulsa uno de nuevo para quitarlo de tu orden.')}</p>
    <div className="link-list">{list.map((entry,i)=><button className="option" type="button" key={entry.year} hidden={ordered.includes(i)}
      onClick={()=>setOrdered([...ordered,i])}>{entry.name[locale]}</button>)}</div>
    <h3>{t('Your order','Tu orden')} · {ordered.length}/{list.length}</h3>
    <div className="link-list">{ordered.map((position,i)=><button className={'option '+(checked ? list[position]===solution[i] ? 'right' : 'wrong' : '')}
      key={position} type="button" disabled={checked} onClick={()=>setOrdered(ordered.filter((index)=>index!==position))}>
      <b>{i+1}.</b> {list[position].name[locale]} {checked && ' · '+list[position].year}</button>)}</div>
    {checked && <div role="status"><h3>{t('Correct order','Orden correcto')}</h3>
      <ol className="initial-clues">{solution.map((entry)=><li key={entry.year}>{entry.year} · {entry.name[locale]}</li>)}</ol>
    </div>}
    <div>{checked ? <button className="btn primary" onClick={()=>onFinish(score)}>{t('See results','Ver resultados')}</button> :
      <button className="btn primary" type="button" disabled={ordered.length!==list.length} onClick={()=>setChecked(true)}>{t('Check order','Comprobar orden')}</button>}</div>
  </div>;
}

// The source includes overseas territories and islands; anchor on the largest ring,
// rather than the first vertex (which can even be on the edge of the world map).
const mapAnchors=new Map(paths.map(([iso,path])=>{
  let best={area:0,x:0,y:0};
  for(const ring of path.split('M ').slice(1)){
    const points=Array.from(ring.matchAll(/(-?[\d.]+),(-?[\d.]+)/g), match=>[Number(match[1]),Number(match[2])]);
    let area=0, x=0, y=0;
    for(let i=0;i<points.length;i++){
      const [x1,y1]=points[i], [x2,y2]=points[(i+1)%points.length];
      const cross=x1*y2-x2*y1;
      area+=cross;
      x+=(x1+x2)*cross;
      y+=(y1+y2)*cross;
    }
    if(Math.abs(area)>best.area)best={area:Math.abs(area),x:x/(3*area),y:y/(3*area)};
  }
  return [iso.toLowerCase(),best] as const;
}));

export function MapGame({ locale, seed, difficulty, scope='all', onFinish }: RunProps) {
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
  const markers: {iso:string;index:number;x:number;y:number;anchorX:number;anchorY:number}[]=[];
  round.options.forEach((item,index)=>{
    const anchor=mapAnchors.get(item.iso);
    if(!anchor?.area)return;
    const clampX=(x:number)=>Math.min(706,Math.max(14,x));
    const clampY=(y:number)=>Math.min(298,Math.max(14,y));
    let x=clampX(anchor.x), y=clampY(anchor.y);
    // Offset crowded markers while keeping a line back to their territory.
    for(let i=0;i<32&&markers.some(marker=>Math.hypot(marker.x-x,marker.y-y)<24);i++){
      const radius=25+Math.floor(i/8)*12, angle=i*Math.PI/4;
      x=clampX(anchor.x+radius*Math.cos(angle));
      y=clampY(anchor.y+radius*Math.sin(angle));
    }
    markers.push({iso:item.iso,index,x,y,anchorX:anchor.x,anchorY:anchor.y});
  });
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
      {paths.map(([iso,d])=>{
        const code=iso.toLowerCase();
        const matching=round.options.some(country=>country.iso===code);
        const result=picked&&(code===round.country.iso?'#5be3a6':code===picked?'#fa8caa':undefined);
        return <path key={iso} d={d} fillRule="evenodd" onClick={matching&&!picked?()=>choose(code):undefined}
          className={matching&&!picked?'selectable':''} style={result?{fill:result}:matching?{fill:'#a489ff'}:undefined}/>;
      })}
      {markers.map(({iso,index:i,x,y,anchorX,anchorY})=>{
        const color=picked?(iso===round.country.iso?'#106241':iso===picked?'#8a2547':'#332168'):'#332168';
        return <g key={iso} onClick={picked?undefined:()=>choose(iso)} style={{cursor:picked?'default':'pointer'}}>
          {Math.hypot(anchorX-x,anchorY-y)>10&&<line x1={anchorX} y1={anchorY} x2={x} y2={y} stroke="white" strokeWidth="1.5" pointerEvents="none"/>}
          <circle cx={x} cy={y} r="15" fill="transparent"/>
          <circle cx={x} cy={y} r="10" fill={color} stroke="white" strokeWidth="1.5"/>
          <text x={x} y={y+4} fill="white" fontSize="12" fontWeight="bold" textAnchor="middle">{'ABCD'[i]}</text>
        </g>;
      })}
    </svg>
    <div className="row" role="group" aria-label={t('Map choices','Opciones del mapa')}>{round.options.map((item,i)=><button key={item.iso}
      className={'btn secondary'+(picked&&item.iso===round.country.iso?' success-text':picked===item.iso?' error-text':'')}
      type="button" disabled={Boolean(picked)} onClick={()=>choose(item.iso)}>{'ABCD'[i]}
      {picked&&item.iso===round.country.iso&&<Check size={16} aria-hidden="true"/>}
      {picked===item.iso&&!correct&&<X size={16} aria-hidden="true"/>}
    </button>)}</div>
    {picked && <><p role="status" className={correct?'success-text':'error-text'}>{correct?t('Correct','Correcto'):
      t('Correct answer: ','Respuesta correcta: ')+ 'ABCD'[round.options.findIndex(item=>item.iso===round.country.iso)]+' · '+round.country.name[locale]}</p>
      <div><button className="btn primary" type="button" onClick={()=>{
        if(index+1===rounds.length) onFinish(score);
        else {setIndex(index+1);setPicked(undefined);}
      }}>{index+1===rounds.length?t('See results','Ver resultados'):t('Next round','Siguiente ronda')}</button></div></>}
  </div>;
}
