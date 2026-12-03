'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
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

export function FootballGrid({locale,seed,difficulty,onFinish,record:trace}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='easy'?2:3;
  const {rows,cols,cells}=useMemo(()=>crossingBoard(seed,size),[seed,size]);
  const [cell,setCell]=useState(0);
  const [value,setValue]=useState('');
  const [filled,setFilled]=useState<Record<number,Player>>({});
  const [revealed,setRevealed]=useState<number[]>([]);
  const [failed,setFailed]=useState(0);
  const [message,setMessage]=useState('');
  const allowed=difficulty==='hard'?3:5;
  const allFilled=Object.keys(filled).length===cells.length;
  const canGuess=!allFilled&&failed<allowed;
  const score=(Object.keys(filled).length-revealed.length)*100;

  function record(player:Player,reveal:boolean) {
    const next={...filled,[cell]:player};
    setFilled(next);
    setValue('');
    if(reveal)setRevealed([...revealed,cell]);
    const open=cells.findIndex((_,index)=>!next[index]);
    if(open>=0)setCell(open);
    setMessage(reveal?t('Solution revealed: ','Solución revelada: ')+player.name:t('Correct.','Correcto.'));
  }
  function submit() {
    if(!value.trim()||!canGuess||filled[cell])return;
    trace?.('guess',value);
    const player=playersFor(cells[cell]).find((candidate)=>playerMatches(candidate,value));
    if(player&&Object.values(filled).some((entry)=>entry.name===player.name)){
      setMessage(t('That player is already in the grid.','Ese jugador ya está en la cuadrícula.'));
      return;
    }
    if(player&&solveCrossing(cells,{...filled,[cell]:player}))record(player,false);
    else if(player)setMessage(t('That player fits, but would leave another square without a solution.','Ese jugador encaja, pero dejaría otra casilla sin solución.'));
    else{
      setFailed(failed+1);
      setMessage(t('No match for both clubs in this player bank.','No hay coincidencia con ambos clubes en este banco.'));
    }
  }
  return <div className="exercise">
    <h2>{t('Find the links','Encuentra los cruces')}</h2>
    <small className="counter">{t('Errors remaining','Fallos restantes')} {Math.max(0,allowed-failed)}</small>
    <div className="football-grid" style={{gridTemplateColumns:'repeat('+(size+1)+',minmax(0,1fr))'}}>
      <span/>{cols.map(clubHeading)}
      {rows.flatMap((club,r)=>[clubHeading(club),...cols.map((col,c)=>{
        const index=r*size+c;
        return <button key={club+col} type="button" className={'option '+(filled[index]?(revealed.includes(index)?'revealed':'right'):cell===index?'selected':'')}
          aria-pressed={cell===index} aria-label={clubs[club]+' × '+clubs[col]+(filled[index]?' · '+filled[index].name:'')}
          disabled={Boolean(filled[index])} onClick={()=>{trace?.('select',index);setCell(index);setValue('');}}>{filled[index]?.name??'+'}</button>;
      })])}
    </div>
    {canGuess&&<form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{clubs[cells[cell][0]]} × {clubs[cells[cell][1]]}
        <input value={value} maxLength={80} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/>
      </label>
      <button className="btn primary" type="submit" disabled={!value.trim()}>{t('Check player','Comprobar jugador')}</button>
    </form>}
    <div className="row">
      {!allFilled&&<button className="btn secondary" type="button" onClick={()=>{
        const player=solveCrossing(cells,filled)?.[cell];
        if(player){trace?.('reveal');record(player,true);}
      }}>{t('Reveal this square','Revelar esta casilla')}</button>}
      <button className="btn secondary" type="button" onClick={()=>{trace?.('finish');onFinish(score);}}>{allFilled||!canGuess?t('See results','Ver resultados'):t('End run','Terminar partida')}</button>
    </div>
    <p role="status">{message}</p>
  </div>;
}

export function StartingLineup({locale,seed,onFinish,record:trace}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const [fixture,setFixture]=useState(seed%matchLineups.length);
  const [filled,setFilled]=useState<Record<number,string>>({});
  const [found,setFound]=useState(0);
  const [cell,setCell]=useState(0);
  const [value,setValue]=useState('');
  const [message,setMessage]=useState('');
  const match=matchLineups[fixture];
  const used=new Set(Object.values(filled));
  const complete=used.size===11;
  const fmt=new Intl.DateTimeFormat(locale,{dateStyle:'long',timeZone:'UTC'});
  function record(name:string,reveal:boolean) {
    const next={...filled,[cell]:name};
    setFilled(next);
    if(!reveal)setFound(found+1);
    const open=match.slots.findIndex((_,index)=>!next[index]);
    if(open>=0)setCell(open);
    setMessage(reveal?t('Revealed: ','Revelado: ')+name:t('Correct: ','Correcto: ')+name);
    setValue('');
  }
  return <div className="exercise">
    <h2>{t('Write the starting eleven','Escribe el once titular')}</h2>
    <label className="field">{t('Match','Partido')}
      <select value={fixture} disabled={used.size>0} onChange={(event)=>{const index=Number(event.target.value);trace?.('fixture',index);setFixture(index);setCell(0);setValue('');setMessage('');}}>
        {matchLineups.map((item,index)=><option key={index} value={index}>{item.team[locale]} − {item.opponent[locale]} · {item.season}</option>)}
      </select>
    </label>
    <p>{match.team[locale]} · {match.competition[locale]} · {match.season} · {fmt.format(new Date(match.date))}</p>
    <span className="counter">{used.size} / 11 · {found*100} pts</span>
    <div className="lineup-board">
      {match.slots.map(({position},index)=><button key={index} type="button" className={'option'+(filled[index]?' right':cell===index?' selected':'')}
        aria-pressed={cell===index} disabled={Boolean(filled[index])} onClick={()=>{trace?.('select',index);setCell(index);setValue('');}}>
        <span>{positionNames[position][locale]} {match.slots.filter((slot)=>slot.position===position).length>1?match.slots.slice(0,index+1).filter((slot)=>slot.position===position).length:''}</span>
        {filled[index]&&<strong>{filled[index]}</strong>}
      </button>)}
    </div>
    {!complete&&<form className="form-stack" onSubmit={(event)=>{
      event.preventDefault();
      if(!value.trim()||complete||filled[cell])return;
      trace?.('guess',value);
      const player=matchSolution(match,cell,value,used);
      if(player)record(player.name,false);
      else setMessage(t('That player does not fit this position or has already been used.','Ese jugador no ocupa esta posición o ya está en el once.'));
    }}>
      <label className="field">{t('Player for','Jugador para')} {positionNames[match.slots[cell].position][locale]}
        <input autoComplete="off" value={value} maxLength={75} onChange={(event)=>setValue(event.target.value)}/>
      </label>
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Check player','Comprobar jugador')}</button>
        <button className="btn secondary" type="button" onClick={()=>{
          const player=match.slots.find((slot)=>slot.position===match.slots[cell].position&&!used.has(slot.name));
          if(player){trace?.('reveal');record(player.name,true);}
        }}>{t('Reveal position','Revelar posición')}</button></div>
    </form>}
    <p role="status">{message}</p>
    <div className="row"><button className="btn secondary" type="button" onClick={()=>{trace?.('finish');onFinish(found*100);}}>{complete?t('See results','Ver resultados'):t('End run','Terminar partida')}</button>
      <a className="text-link" href={match.source} target="_blank" rel="noreferrer">{t('Match source','Fuente del partido')}</a></div>
  </div>;
}

type Side=1|2;
type Tile={owner:0|Side;player?:Player};
export function TouchlineRivals({locale,seed,difficulty,day,paused,onFinish,record:trace}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='easy'?2:3;
  const {rows,cols,cells}=useMemo(()=>crossingBoard(seed,size,day!==undefined),[seed,size,day]);
  const [local,setLocal]=useState(false);
  const [board,setBoard]=useState<Record<number,Tile>>({});
  const [side,setSide]=useState<Side>(1);
  const [cell,setCell]=useState(0);
  const [value,setValue]=useState('');
  const [message,setMessage]=useState('');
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
    if(pass)trace?.('pass');
    else trace?.('guess',value);
    const fixed:Record<number,Player>={};
    Object.entries(board).forEach(([i,tile])=>{if(tile.player)fixed[Number(i)]=tile.player;});
    const player=pass?undefined:playersFor(cells[cell],day!==undefined).find((p)=>playerMatches(p,value));
    if(player&&Object.values(fixed).some((p)=>p.name===player.name)){
      setMessage(t('That player has already been used.','Ese jugador ya se ha usado.'));
      return;
    }
    const solution=player?solveCrossing(cells,{...fixed,[cell]:player},day!==undefined):solveCrossing(cells,fixed,day!==undefined);
    if(player&&!solution){
      setMessage(t('That answer would leave another space without a solution.','Esa respuesta dejaría otra zona sin solución.'));
      return;
    }
    const next:Record<number,Tile>={...board,[cell]:player?{owner:side,player}:{owner:0}};
    let note=player?t('Space claimed.','Zona tomada.'):t('Space blocked.','Zona bloqueada.');
    if(!local&&solution){
      const open=cells.map((_,i)=>i).filter((i)=>!next[i]);
      if(open.length){
        const i=difficulty==='easy'?open[(seed>>>0)%open.length]:open.reduce((best,index)=>{
          const score=(candidate:number)=>territoryScore(cells.map((_,n)=>n===candidate?2:next[n]?.owner),size,2);
          return score(index)>score(best)?index:best;
        });
        next[i]={owner:2,player:solution[i]};
        note+=' '+t('Computer played ','El ordenador jugó a ')+solution[i].name+'.';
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
        <select value={local?'local':'computer'} onChange={(event)=>{const chosen=event.target.value==='local';trace?.('opponent',chosen);setLocal(chosen);changeClock(0);}}>
          <option value="computer">{t('Computer','Ordenador')}</option><option value="local">{t('Two players on this device','Dos jugadores en este dispositivo')}</option>
        </select>
      </label>
      {local&&<label className="field">{t('Time per player','Tiempo por jugador')}
        <select value={clock} onChange={(event)=>{const seconds=Number(event.target.value);trace?.('clock',seconds);changeClock(seconds);}}>
          <option value={0}>{t('No clock','Sin reloj')}</option><option value={60}>60 s</option><option value={120}>120 s</option>
        </select>
      </label>}
    </div>}
    <span className="counter">{sideName(1)} {scores[0]} · {sideName(2)} {scores[1]}</span>
    {timed&&<div className="row" role="group" aria-label={t('Match clocks','Relojes de la partida')}>
      {([1,2] as const).map((owner)=><span className="counter" key={owner}>{sideName(owner)} · {timeLeft(owner)} s</span>)}
    </div>}
    <div className="football-grid territory-grid" style={{gridTemplateColumns:'repeat('+(size+1)+',minmax(0,1fr))'}}>
      <span/>{cols.map(clubHeading)}
      {rows.flatMap((club,r)=>[clubHeading(club),...cols.map((col,c)=>{
        const index=r*size+c,tile=board[index];
        return <button type="button" key={club+col} className={'option '+(tile?'territory-'+tile.owner:cell===index?'selected':'')}
          aria-label={clubs[club]+' × '+clubs[col]+(tile?.player?' · '+sideName(tile.owner as Side)+' · '+tile.player.name:'')}
          disabled={Boolean(tile)||complete} aria-pressed={cell===index} onClick={()=>{trace?.('select',index);setCell(index);setValue('');}}>
          {tile?.player?tile.owner+' · '+tile.player.name:tile?t('Blocked','Bloqueada'):'+'}
        </button>;
      })])}
    </div>
    {complete?<div className="row"><strong role="status">{report}</strong><button className="btn primary" onClick={()=>{trace?.('finish');onFinish(scores[0]*100,report);}}>{t('See results','Ver resultados')}</button></div>:
      <form className="form-stack" onSubmit={(event)=>{event.preventDefault();turn(false);}}>
        <label className="field">{sideName(side)} · {clubs[cells[cell][0]]} × {clubs[cells[cell][1]]}<input value={value} maxLength={75} autoComplete="off" onChange={(event)=>setValue(event.target.value)}/></label>
        <div className="row"><button type="submit" className="btn primary" disabled={!value.trim()}>{t('Claim space','Tomar zona')}</button>
          <button type="button" className="btn secondary" onClick={()=>turn(true)}>{t('Pass and block','Pasar y bloquear')}</button></div>
      </form>}
    <p role="status">{message}</p>
  </div>;
}

export function PlayerRadar({locale,seed,day,difficulty,scope='all',onFinish,record:trace}:RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const selectable=day===undefined?radarPlayersForScope(scope as FootballScope):radarPlayers;
  const target=day===undefined?selectable[Math.floor(random(seed)()*selectable.length)]:radarTarget(seed,day);
  const choices=selectable.map(({name})=>name).sort();
  const [history,setHistory]=useState<Array<{name:string;distance:ReturnType<typeof radarDistance>}>>([]);
  const [value,setValue]=useState('');
  const [hint,setHint]=useState(false);
  const [message,setMessage]=useState('');
  const [gaveUp,setGaveUp]=useState(false);
  const limit=difficulty==='easy'?12:difficulty==='hard'?6:9;
  const solved=history.some((entry)=>entry.distance.exact);
  const done=solved||history.length===limit||gaveUp;
  if(!target)return <p className="exercise" role="status">{t('No players match this league.','No hay jugadores para esta liga.')}</p>;

  function submit() {
    if(done||!value.trim())return;
    trace?.('guess',value);
    const key=normalize(value);
    const player=day===undefined?selectable.find(p=>[p.name,...p.aliases].some(name=>normalize(name)===key)):radarGuess(value);
    if(!player||!choices.includes(player.name)){setMessage(t('Choose a player from the available list.','Elige un jugador de la lista disponible.'));return;}
    if(history.some(({name})=>name===player.name)){setMessage(t('You have already tried that player.','Ya has probado con ese jugador.'));return;}
    setHistory([...history,{name:player.name,distance:radarDistance(target,player)}]);
    setMessage('');
    setValue('');
  }
  return <div className="exercise">
    <h2>{t('Find the mystery player','Encuentra al futbolista secreto')}</h2>
    <span className="counter">{t('Guesses','Intentos')} {history.length} / {limit}</span>
    {hint&&<p>{t('Hint · position','Pista · posición')} <strong>{target.roleName[locale]}</strong></p>}
    {!done&&<form className="form-stack" onSubmit={(event)=>{event.preventDefault();submit();}}>
      <label className="field">{t('Footballer','Futbolista')}
        <input value={value} maxLength={85} list="radar-player-names" autoComplete="off" onChange={(event)=>setValue(event.target.value)}/>
      </label>
      <datalist id="radar-player-names">{choices.map((name)=><option value={name} key={name}/>)}</datalist>
      <div className="row"><button className="btn primary" type="submit" disabled={!value.trim()}>{t('Compare player','Comparar jugador')}</button>
        {!hint&&<button className="btn secondary" type="button" onClick={()=>{trace?.('hint');setHint(true);}}>{t('Position hint','Pista de posición')}</button>}
        <button className="btn secondary" type="button" onClick={()=>{trace?.('give-up');setGaveUp(true);}}>{t('Give up','Rendirse')}</button></div>
    </form>}
    <p role="status">{message}</p>
    <ol className="radar-results" aria-label={t('Your guesses','Tus intentos')}>{[...history].reverse().map(({name,distance})=><li key={name}>
      <div className="row"><strong>{name}</strong><span className="counter">{distance.score}%</span></div>
      <progress max={100} value={distance.score} aria-label={t('Similarity','Similitud')}/>
      <small>{distance.nation?t('Same national team','Misma selección'):t('Different national team','Selección distinta')} · {distance.role?t('Same position group','Mismo grupo de posición'):t('Different position group','Grupo de posición distinto')} · {t('Clubs in common','Clubes en común')} {distance.shared.length}</small>
    </li>)}</ol>
    {done&&<div className="row"><strong>{target.name}</strong><button className="btn primary" type="button"
      onClick={()=>{trace?.('finish');onFinish(solved?Math.max(100,(limit-history.length+1)*100-(hint?50:0)):0);}}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}
