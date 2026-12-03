'use client';

import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { clubs } from '@/lib/games/football';
import { crossingBoard, playerMatches, playersFor, solveCrossing } from '@/lib/games/football-crossing';
import { matchLineups, matchSolution, positionNames } from '@/lib/games/football-fixtures';
import { radarDistance, radarGuess, radarPlayers, radarTarget, territoryScore } from '@/lib/games/football-play';
import { say } from '@/lib/i18n';
import { radarPlayersForScope,type FootballScope } from '@/lib/games/quiz-football-scope';
import { normalize,random } from '@/lib/games/random';
import { ClubBadge } from './club-badge';
import type { RunProps } from './types';

type Player = ReturnType<typeof playersFor>[number];
const clubHeading=(code:keyof typeof clubs)=><span className="field-team" key={code}><ClubBadge name={clubs[code]}/><span>{clubs[code]}</span></span>;

function moveSquareFocus(event:KeyboardEvent<HTMLButtonElement>,index:number,size:number){
  const directions:Record<string,[number,number]>={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]};
  const direction=Object.hasOwn(directions,event.key)?directions[event.key]:undefined;
  if(!direction)return;
  event.preventDefault();
  const grid=event.currentTarget.closest('.football-grid');
  let row=Math.floor(index/size)+direction[0];
  let column=index%size+direction[1];
  while(row>=0&&row<size&&column>=0&&column<size){
    const target=grid?.querySelector<HTMLButtonElement>('[data-football-square="'+(row*size+column)+'"]');
    if(target&&!target.disabled){target.focus();return;}
    row+=direction[0];column+=direction[1];
  }
}

function noticeClass(kind:'good'|'bad'|'neutral'){
  return kind==='good'?'feedback success-text':kind==='bad'?'feedback error-text':'feedback';
}

export function FootballGrid({locale,seed,difficulty,onFinish}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='easy'?2:3;
  const {rows,cols,cells}=useMemo(()=>crossingBoard(seed,size),[seed,size]);
  const [cell,setCell]=useState(0);
  const [value,setValue]=useState('');
  const [filled,setFilled]=useState<Record<number,Player>>({});
  const [revealed,setRevealed]=useState<number[]>([]);
  const [failed,setFailed]=useState(0);
  const [message,setMessage]=useState('');
  const [notice,setNotice]=useState<'good'|'bad'|'neutral'>('neutral');
  const allowed=difficulty==='hard'?3:5;
  const allFilled=Object.keys(filled).length===cells.length;
  const canGuess=!allFilled&&failed<allowed;
  const solved=Object.keys(filled).length-revealed.length;
  const score=solved*100;

  function record(player:Player,reveal:boolean) {
    const next={...filled,[cell]:player};
    setFilled(next);
    setValue('');
    if(reveal)setRevealed([...revealed,cell]);
    const open=cells.findIndex((_,index)=>!next[index]);
    if(open>=0)setCell(open);
    setNotice(reveal?'neutral':'good');
    setMessage((reveal?t('Revealed (no points): ','Revelado (sin puntos): '):t('Correct (+100): ','Correcto (+100): '))+player.name);
  }
  function submit() {
    if(!canGuess||!value.trim()||filled[cell])return;
    setNotice('bad');
    const player=playersFor(cells[cell]).find((candidate)=>playerMatches(candidate,value));
    if(player&&Object.values(filled).some((entry)=>entry.name===player.name)){
      setMessage(t('That player is already in the grid.','Ese jugador ya está en la cuadrícula.'));
      return;
    }
    if(player&&solveCrossing(cells,{...filled,[cell]:player}))record(player,false);
    else if(player)setMessage(t('That player fits, but would leave another square without a solution.','Ese jugador encaja, pero dejaría otra casilla sin solución.'));
    else{
      setFailed(failed+1);
      setMessage(failed+1>=allowed?t('No errors left. View your results or reveal a square.','Sin fallos disponibles. Mira tus resultados o revela una casilla.'):
        t('That player does not match both clubs in this game.','Ese jugador no coincide con los dos clubes en este juego.'));
    }
  }
  return <div className="exercise">
    <h2>{t('Find the links','Encuentra los cruces')}</h2>
    <span className="counter">{t('Solved','Resueltas')} {solved} / {cells.length} · {score} pts · {t('Errors left','Fallos restantes')} {Math.max(0,allowed-failed)}</span>
    <div className="football-grid" role="group" aria-label={t('Club crossing grid','Cuadrícula de cruces')} style={{gridTemplateColumns:'repeat('+(size+1)+',minmax(0,1fr))'}}>
      <span/>{cols.map(clubHeading)}
      {rows.flatMap((club,r)=>[clubHeading(club),...cols.map((col,c)=>{
        const index=r*size+c;
        return <button key={club+col} type="button" className={'option '+(filled[index]?(revealed.includes(index)?'revealed':'right'):cell===index?'selected':'')}
          aria-pressed={cell===index} aria-label={clubs[club]+' × '+clubs[col]+(filled[index]?' · '+filled[index].name:'')}
          data-football-square={index} onKeyDown={(event)=>moveSquareFocus(event,index,size)}
          disabled={Boolean(filled[index])} onClick={()=>{setCell(index);setValue('');setMessage('');}}>{filled[index]?.name??'+'}</button>;
      })])}
    </div>
    {canGuess&&<form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{clubs[cells[cell][0]]} × {clubs[cells[cell][1]]}
        <input value={value} maxLength={80} placeholder={t('Player name','Nombre del jugador')} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/>
      </label>
      <button className="btn primary" type="submit" disabled={!value.trim()}>{t('Check player','Comprobar jugador')}</button>
    </form>}
    <div className="row">
      {!allFilled&&<button className="btn secondary" type="button" onClick={()=>{
        const player=solveCrossing(cells,filled)?.[cell];
        if(player)record(player,true);
      }}>{t('Reveal this square','Revelar esta casilla')}</button>}
      <button className={allFilled||!canGuess?"btn primary":"btn secondary"} type="button" onClick={()=>onFinish(score)}>{allFilled||!canGuess?t('See results','Ver resultados'):t('End run','Terminar partida')}</button>
    </div>
    <p role="status" className={noticeClass(notice)}>{message}</p>
  </div>;
}

export function StartingLineup({locale,seed,onFinish}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const [fixture,setFixture]=useState(seed%matchLineups.length);
  const [filled,setFilled]=useState<Record<number,string>>({});
  const [found,setFound]=useState(0);
  const [revealed,setRevealed]=useState<number[]>([]);
  const [cell,setCell]=useState(0);
  const [value,setValue]=useState('');
  const [message,setMessage]=useState('');
  const [notice,setNotice]=useState<'good'|'bad'|'neutral'>('neutral');
  const match=matchLineups[fixture];
  const used=new Set(Object.values(filled));
  const complete=used.size===11;
  const fmt=new Intl.DateTimeFormat(locale,{dateStyle:'long',timeZone:'UTC'});
  function record(name:string,reveal:boolean) {
    const next={...filled,[cell]:name};
    setFilled(next);
    if(reveal)setRevealed([...revealed,cell]);
    else setFound(found+1);
    const open=match.slots.findIndex((_,index)=>!next[index]);
    if(open>=0)setCell(open);
    setNotice(reveal?'neutral':'good');
    setMessage((reveal?t('Revealed (no points): ','Revelado (sin puntos): '):t('Correct (+100): ','Correcto (+100): '))+name);
    setValue('');
  }
  return <div className="exercise">
    <h2>{t('Write the starting eleven','Escribe el once titular')}</h2>
    <label className="field">{t('Match','Partido')}
      <select value={fixture} disabled={used.size>0} onChange={(event)=>{setFixture(Number(event.target.value));setCell(0);setValue('');setMessage('');}}>
        {matchLineups.map((item,index)=><option key={index} value={index}>{item.team[locale]} − {item.opponent[locale]} · {item.season}</option>)}
      </select>
    </label>
    <p>{match.team[locale]} · {match.competition[locale]} · {match.season} · {fmt.format(new Date(match.date))}</p>
    <span className="counter">{t('Filled','Completadas')} {used.size} / 11 · {t('Correct guesses','Aciertos')} {found} · {found*100} pts</span>
    <div className="lineup-board" role="group" aria-label={t('Starting lineup positions','Posiciones del once titular')}>
      {match.slots.map(({position},index)=><button key={index} type="button" className={'option'+(filled[index]?(revealed.includes(index)?' revealed':' right'):cell===index?' selected':'')}
        aria-pressed={cell===index} disabled={Boolean(filled[index])} onClick={()=>{setCell(index);setValue('');setMessage('');}}>
        <span>{positionNames[position][locale]} {match.slots.filter((slot)=>slot.position===position).length>1?match.slots.slice(0,index+1).filter((slot)=>slot.position===position).length:''}</span>
        {filled[index]&&<strong>{filled[index]}</strong>}
        {revealed.includes(index)&&<small>{t('Revealed','Revelado')}</small>}
      </button>)}
    </div>
    {!complete&&<form className="form-stack" onSubmit={(event)=>{
      event.preventDefault();
      const player=matchSolution(match,cell,value,used);
      if(player)record(player.name,false);
      else{setNotice('bad');setMessage(t('That player does not fit this position or has already been used.','Ese jugador no ocupa esta posición o ya está en el once.'));}
    }}>
      <label className="field">{t('Player for','Jugador para')} {positionNames[match.slots[cell].position][locale]}
        <input autoComplete="off" value={value} maxLength={75} onChange={(event)=>setValue(event.target.value)}/>
      </label>
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Check player','Comprobar jugador')}</button>
        <button className="btn secondary" type="button" onClick={()=>{
          const player=match.slots.find((slot)=>slot.position===match.slots[cell].position&&!used.has(slot.name));
          if(player)record(player.name,true);
        }}>{t('Reveal position','Revelar posición')}</button></div>
    </form>}
    <p role="status" className={noticeClass(notice)}>{message}</p>
    <div className="row"><button className={complete?"btn primary":"btn secondary"} type="button" onClick={()=>onFinish(found*100)}>{complete?t('See results','Ver resultados'):t('End run','Terminar partida')}</button>
      <a className="text-link" href={match.source} target="_blank" rel="noreferrer">{t('Match source','Fuente del partido')}</a></div>
  </div>;
}

type Side=1|2;
type Tile={owner:0|Side;player?:Player};
export function TouchlineRivals({locale,seed,difficulty,day,paused,onFinish}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='easy'?2:3;
  const {rows,cols,cells}=useMemo(()=>crossingBoard(seed,size,day!==undefined),[seed,size,day]);
  const [local,setLocal]=useState(false);
  const [board,setBoard]=useState<Record<number,Tile>>({});
  const [side,setSide]=useState<Side>(1);
  const [cell,setCell]=useState(0);
  const [value,setValue]=useState('');
  const [message,setMessage]=useState('');
  const [notice,setNotice]=useState<'good'|'bad'|'neutral'>('neutral');
  const [clock,setClock]=useState(0);
  const [reserves,setReserves]=useState<[number,number]>([0,0]);
  const [startedAt,setStartedAt]=useState(0);
  const [now,setNow]=useState(0);
  const pauseOffset=useRef(0);
  const pausedAt=useRef<number|null>(null);
  const played=Object.keys(board).length;
  const timed=clock>0;
  const expired=timed&&now-startedAt>=reserves[side-1];
  const boardFull=played===cells.length;
  const complete=boardFull||expired;

  useEffect(()=>{
    if(!timed||complete)return;
    if(paused){
      pausedAt.current=Date.now();
      return;
    }
    if(pausedAt.current!==null){
      pauseOffset.current+=Date.now()-pausedAt.current;
      pausedAt.current=null;
    }
    const interval=window.setInterval(()=>setNow(Date.now()-pauseOffset.current),200);
    return ()=>window.clearInterval(interval);
  },[timed,complete,paused]);

  function changeClock(seconds:number) {
    const start=Date.now()-pauseOffset.current;
    setClock(seconds);
    setReserves([seconds*1000,seconds*1000]);
    setStartedAt(start);
    setNow(start);
  }

  function timeLeft(owner:Side) {
    const elapsed=owner===side&&!boardFull?now-startedAt:0;
    return Math.ceil(Math.max(0,reserves[owner-1]-elapsed)/1000);
  }
  const scores=([1,2] as const).map((owner)=>territoryScore(cells.map((_,i)=>board[i]?.owner),size,owner));
  const sideName=(owner:Side)=>owner===1?t('Player 1','Jugador 1'):local?t('Player 2','Jugador 2'):t('Computer','Ordenador');

  function turn(pass:boolean) {
    const playedAt=Date.now()-pauseOffset.current;
    if(paused||board[cell]||complete||(!pass&&!value.trim())||(timed&&playedAt-startedAt>=reserves[side-1]))return;
    const fixed:Record<number,Player>={};
    Object.entries(board).forEach(([i,tile])=>{if(tile.player)fixed[Number(i)]=tile.player;});
    const player=pass?undefined:playersFor(cells[cell],day!==undefined).find((p)=>playerMatches(p,value));
    if(player&&Object.values(fixed).some((p)=>p.name===player.name)){
      setNotice('bad');
      setMessage(t('That player has already been used.','Ese jugador ya se ha usado.'));
      return;
    }
    const solution=player?solveCrossing(cells,{...fixed,[cell]:player},day!==undefined):solveCrossing(cells,fixed,day!==undefined);
    if(player&&!solution){
      setNotice('bad');
      setMessage(t('That answer would leave another space without a solution.','Esa respuesta dejaría otra zona sin solución.'));
      return;
    }
    const next:Record<number,Tile>={...board,[cell]:player?{owner:side,player}:{owner:0}};
    let note=player?t('Space claimed: ','Zona tomada: ')+player.name+'.':pass?t('Turn passed. Space blocked.','Turno pasado. Zona bloqueada.'):
      t('No match for both clubs. Space blocked.','No coincide con ambos clubes. Zona bloqueada.');
    if(!local&&solution){
      const open=cells.map((_,i)=>i).filter((i)=>!next[i]);
      if(open.length){
        const i=difficulty==='easy'?open[(seed>>>0)%open.length]:open.reduce((best,index)=>{
          const score=(candidate:number)=>territoryScore(cells.map((_,n)=>n===candidate?2:next[n]?.owner),size,2);
          return score(index)>score(best)?index:best;
        });
        next[i]={owner:2,player:solution[i]};
        note+=' '+t('Computer claimed ','El ordenador tomó ')+clubs[cells[i][0]]+' × '+clubs[cells[i][1]]+' · '+solution[i].name+'.';
      }
    }
    if(timed){
      const left:[number,number]=[...reserves];
      left[side-1]-=playedAt-startedAt;
      setReserves(left);
      setStartedAt(playedAt);
      setNow(playedAt);
    }
    setBoard(next);
    const open=cells.findIndex((_,i)=>!next[i]);
    if(open>=0)setCell(open);
    setNotice(player?'good':pass?'neutral':'bad');
    setMessage(note);
    setValue('');
    if(local)setSide(side===1?2:1);
  }

  const winner=expired?(side===1?2:1):scores[0]===scores[1]?null:scores[0]>scores[1]?1:2;
  const result=winner===null?t('Draw','Empate'):sideName(winner)+' · '+t('wins','gana');
  const report=expired?t('Time expired','Tiempo agotado')+' · '+result:result;
  return <div className="exercise">
    <h2>{t('Build your territory','Domina el campo')}</h2>
    {day===undefined&&played===0&&!complete&&<div className="row">
      <label className="field">{t('Opponent','Rival')}
        <select value={local?'local':'computer'} onChange={(event)=>{setLocal(event.target.value==='local');changeClock(0);}}>
          <option value="computer">{t('Computer','Ordenador')}</option><option value="local">{t('Two players on this device','Dos jugadores en este dispositivo')}</option>
        </select>
      </label>
      {local&&<label className="field">{t('Time per player','Tiempo por jugador')}
        <select value={clock} onChange={(event)=>changeClock(Number(event.target.value))}>
          <option value={0}>{t('No clock','Sin reloj')}</option><option value={60}>60 s</option><option value={120}>120 s</option>
        </select>
      </label>}
    </div>}
    <div className="row">
      <span className="counter">{sideName(1)} {scores[0]} · {sideName(2)} {scores[1]}</span>
      {!complete&&<strong className="tag" aria-live="polite">{t('Turn','Turno')}: {sideName(side)}</strong>}
    </div>
    {timed&&<div className="row" role="group" aria-label={t('Match clocks','Relojes de la partida')}>
      {([1,2] as const).map((owner)=><span className="counter" key={owner}>{sideName(owner)} · {timeLeft(owner)} s</span>)}
    </div>}
    <div className="football-grid territory-grid" role="group" aria-label={t('Football territory board','Tablero de zonas de fútbol')} style={{gridTemplateColumns:'repeat('+(size+1)+',minmax(0,1fr))'}}>
      <span/>{cols.map(clubHeading)}
      {rows.flatMap((club,r)=>[clubHeading(club),...cols.map((col,c)=>{
        const index=r*size+c,tile=board[index];
        return <button type="button" key={club+col} className={'option '+(tile?'territory-'+tile.owner:cell===index?'selected':'')}
          aria-label={clubs[club]+' × '+clubs[col]+(tile?.player?' · '+sideName(tile.owner as Side)+' · '+tile.player.name:'')}
          data-football-square={index} onKeyDown={(event)=>moveSquareFocus(event,index,size)}
          disabled={Boolean(tile)||complete} aria-pressed={cell===index} onClick={()=>{setCell(index);setValue('');setMessage('');}}>
          {tile?.player?tile.owner+' · '+tile.player.name:tile?t('Blocked','Bloqueada'):'+'}
        </button>;
      })])}
    </div>
    {complete?<div className="row"><strong role="status">{report}</strong><button className="btn primary" type="button" onClick={()=>onFinish(scores[0]*100,report)}>{t('See results','Ver resultados')}</button></div>:
      <form className="form-stack" onSubmit={(event)=>{event.preventDefault();turn(false);}}>
        <label className="field">{sideName(side)} · {clubs[cells[cell][0]]} × {clubs[cells[cell][1]]}<input value={value} maxLength={75} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/></label>
        <div className="row"><button type="submit" className="btn primary" disabled={!value.trim()}>{t('Claim space','Tomar zona')}</button>
          <button type="button" className="btn secondary" onClick={()=>turn(true)}>{t('Pass and block','Pasar y bloquear')}</button></div>
      </form>}
    <p role="status" className={noticeClass(notice)}>{message}</p>
  </div>;
}

export function PlayerRadar({locale,seed,day,difficulty,scope='all',onFinish}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const selectable=day===undefined?radarPlayersForScope(scope as FootballScope):radarPlayers;
  const target=day===undefined?selectable[Math.floor(random(seed)()*selectable.length)]:radarTarget(seed,day);
  const choices=selectable.map(({name})=>name).sort();
  const suggestionsLabel=useId();
  const [history,setHistory]=useState<Array<{name:string;distance:ReturnType<typeof radarDistance>}>>([]);
  const [value,setValue]=useState('');
  const [hint,setHint]=useState(false);
  const [message,setMessage]=useState('');
  const [notice,setNotice]=useState<'good'|'bad'|'neutral'>('neutral');
  const [gaveUp,setGaveUp]=useState(false);
  const limit=difficulty==='easy'?12:difficulty==='hard'?6:9;
  const solved=history.some((entry)=>entry.distance.exact);
  const done=solved||history.length===limit||gaveUp;
  const normalized=normalize(value);
  const suggestions=normalized.length>=2?selectable.filter((p)=>!history.some(({name})=>name===p.name)&&
    normalize(p.name)!==normalized&&[p.name,...p.aliases].some((name)=>normalize(name).includes(normalized))).slice(0,4):[];
  if(!target)return <p className="exercise" role="status">{t('No players match this league.','No hay jugadores para esta liga.')}</p>;

  function submit(answer=value) {
    if(done||!answer.trim())return;
    const key=normalize(answer);
    const player=day===undefined?selectable.find(p=>[p.name,...p.aliases].some(name=>normalize(name)===key)):radarGuess(answer);
    if(!player||!choices.includes(player.name)){setNotice('bad');setMessage(t('Player not found. Type at least two letters for suggestions.','No se encontró al jugador. Escribe al menos dos letras para ver sugerencias.'));return;}
    if(history.some(({name})=>name===player.name)){setNotice('bad');setMessage(t('You have already tried that player.','Ya has probado con ese jugador.'));return;}
    const distance=radarDistance(target,player);
    setHistory([...history,{name:player.name,distance}]);
    setNotice(distance.exact?'good':'neutral');
    setMessage(player.name+' · '+(distance.exact?t('Mystery player found','Futbolista encontrado'):distance.score+'% '+t('similarity','de similitud')));
    setValue('');
  }
  return <div className="exercise">
    <h2>{t('Find the mystery player','Encuentra al futbolista secreto')}</h2>
    <span className="counter">{t('Guesses','Intentos')} {history.length} / {limit}</span>
    {hint&&<p>{t('Hint · position','Pista · posición')} <strong>{target.roleName[locale]}</strong></p>}
    {!done&&<form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Footballer','Futbolista')}
        <input value={value} maxLength={85} placeholder={t('Type a name to show suggestions','Escribe un nombre para ver sugerencias')} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/>
      </label>
      {suggestions.length>0&&<div role="group" aria-labelledby={suggestionsLabel}>
        <small id={suggestionsLabel}>{t('Matching players','Jugadores coincidentes')}</small>
        <div className="row">{suggestions.map(({name})=><button type="button" className="btn secondary" key={name}
          aria-label={t('Choose ','Elegir ')+name} onClick={()=>submit(name)}>{name}</button>)}</div>
      </div>}
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Compare player','Comparar jugador')}</button>
        {!hint&&<button className="btn secondary" type="button" onClick={()=>setHint(true)}>{t('Position hint','Pista de posición')}</button>}
        <button className="btn secondary" type="button" onClick={()=>setGaveUp(true)}>{t('Give up','Rendirse')}</button></div>
    </form>}
    <p role="status" className={noticeClass(notice)}>{message}</p>
    <ol className="radar-results" aria-label={t('Your guesses','Tus intentos')}>{[...history].reverse().map(({name,distance})=><li key={name}>
      <div className="row"><strong>{name}</strong><span className="counter">{distance.score}%</span></div>
      <progress max={100} value={distance.score} aria-label={t('Similarity','Similitud')}/>
      <small>{distance.nation?t('Same national team','Misma selección'):t('Different national team','Selección distinta')} · {distance.role?t('Same position group','Mismo grupo de posición'):t('Different position group','Grupo de posición distinto')} · {t('Clubs in common','Clubes en común')} {distance.shared.length}</small>
    </li>)}</ol>
    {done&&<div className="row"><strong>{solved?t('Found: ','Encontrado: '):t('The player was ','El futbolista era ')}{target.name}</strong><button className="btn primary" type="button"
      onClick={()=>onFinish(solved?Math.max(100,(limit-history.length+1)*100-(hint?50:0)):0)}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}
