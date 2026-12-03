'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, RotateCw, Sparkles } from 'lucide-react';
import { say } from '@/lib/i18n';
import { blockHeight, blockStart, blockWidth, fits, moveBlock, snakeSize, snakeStart, snakeStep, type Direction } from '@/lib/games/arcade';
import { random } from '@/lib/games/random';
import type { RunProps } from './types';

const keys: Record<string,Direction> = { ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right' };
const arrows = { up:ArrowUp, down:ArrowDown, left:ArrowLeft, right:ArrowRight };

const touchTarget={minWidth:44,minHeight:44,touchAction:'manipulation'} as const;

function usePlayFocus<T extends HTMLElement>(){
  const ref=useRef<T>(null);
  useEffect(()=>{
    const board=ref.current;
    if(board&&!board.closest('[inert]'))board.focus({preventScroll:true});
  },[]);
  return ref;
}

function isSpace(event:KeyboardEvent){return event.code==='Space'||event.key===' ';}

function gameKey(event:KeyboardEvent, paused:boolean){
  if(paused||event.defaultPrevented||event.ctrlKey||event.altKey||event.metaKey)return false;
  const target=event.target;
  if(!(target instanceof Element)||target.closest('a, input, select, textarea, [contenteditable]:not([contenteditable="false"])'))return false;
  // Do not turn Enter/Space on a focused game button into a different shortcut.
  return !isSpace(event)||!target.closest('button');
}

export function SnakeGame({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const [state,setState]=useState(snakeStart);
  const simulation=useRef(snakeStart());
  const rng=useRef(random(seed));
  const surface=usePlayFocus<HTMLDivElement>();
  const direction=useRef<Direction | undefined>(undefined);
  const [swipes,setSwipes]=useState(false);
  const initialTouch=useRef<{id:number;x:number;y:number} | undefined>(undefined);
  const interval={easy:245,standard:182,hard:117}[difficulty];
  function steer(move:Direction){
    if(paused||simulation.current.ended||direction.current)return;
    const current=simulation.current.direction;
    if(current===move||({left:'right',right:'left',up:'down',down:'up'} as const)[current]===move)return;
    direction.current=move;
  }
  function handleKey(event:KeyboardEvent<HTMLDivElement>){
    if(!gameKey(event,paused))return;
    const move=keys[event.key]??keys[event.key.toLowerCase()];
    if(move){event.preventDefault();steer(move);}
  }
  useEffect(()=>{
    if(paused)return;
    const timer=window.setInterval(()=>{
      const current=simulation.current;
      const next=snakeStep(current,direction.current??current.direction,rng.current);
      direction.current=undefined;
      simulation.current=next;
      setState(next);
      if(next.ended){window.clearInterval(timer);onFinish(next.score);}
    },interval);
    return()=>window.clearInterval(timer);
  },[paused,onFinish,interval]);
  const parts=new Set(state.body.map(([x,y])=>y*snakeSize+x));
  const head=state.body[0][1]*snakeSize+state.body[0][0];
  const spark=state.spark[1]*snakeSize+state.spark[0];
  const label=t('Snake board','Tablero de serpiente');
  return <div className="exercise" role="group" aria-label={t('Snake controls','Controles de la serpiente')} onKeyDown={handleKey}>
    <div className="row"><h2>{t('Collect sparks','Atrapa chispas')}</h2><span className="counter">{state.score} pts</span></div>
    <div ref={surface} tabIndex={0} role="group" className="board arcade-board snake-board"
      style={{gridTemplateColumns:'repeat('+snakeSize+',1fr)',touchAction:swipes?'none':'auto'}} aria-label={label}
      onPointerDown={(event)=>{
        if(paused||!swipes||event.pointerType==='mouse'||!event.isPrimary)return;
        initialTouch.current={id:event.pointerId,x:event.clientX,y:event.clientY};
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerCancel={()=>{initialTouch.current=undefined;}}
      onLostPointerCapture={()=>{initialTouch.current=undefined;}}
      onPointerUp={(event)=>{
        const start=initialTouch.current;
        if(!start||start.id!==event.pointerId)return;
        initialTouch.current=undefined;
        const dx=event.clientX-start.x,dy=event.clientY-start.y;
        if(Math.max(Math.abs(dx),Math.abs(dy))>=16)steer(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
      }}>
      {Array.from({length:snakeSize**2},(_,i)=><span key={i} className={'board-cell '+(i===head?'snake-head':parts.has(i)?'snake-body':i===spark?'snake-spark':'')}/>)}
    </div>
    <div className="controls">{(['left','up','down','right'] as const).map((move,index)=>{
      const Icon=arrows[move];
      return <button key={move} type="button" style={touchTarget} aria-label={t(['Left','Up','Down','Right'][index],['Izquierda','Arriba','Abajo','Derecha'][index])} onClick={()=>steer(move)}><Icon aria-hidden="true" size={19} style={{margin:'auto'}}/></button>;
    })}</div>
    <div className="row">
      <button type="button" className="btn secondary" style={touchTarget} aria-pressed={swipes} onClick={()=>setSwipes(!swipes)}>{t('Swipe controls','Controles por deslizamiento')}</button>
      <button type="button" className="btn secondary" onClick={()=>onFinish(simulation.current.score)}>{t('End run','Terminar partida')}</button></div>
  </div>;
}

const blocks = ['#143441','#7457e7','#248b6d','#e68748','#dc4ca3','#197eb2'];
type BlockMove=Parameters<typeof moveBlock>[1];
const blockKeys:Record<string,BlockMove>={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'rotate',' ':'drop'};
export function FallingBlocks({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const rng=useRef(random(seed));
  const [state,setState]=useState(()=>blockStart(random(seed)));
  const simulation=useRef(state);
  const surface=usePlayFocus<HTMLDivElement>();
  const move=useCallback((action:BlockMove)=>{
    if(paused||simulation.current.ended)return;
    const next = moveBlock(simulation.current,action,rng.current);
    simulation.current=next;
    setState(next);
    if(next.ended)onFinish(next.score,tally(next.lines));
  },[onFinish,paused]);
  function tally(lines:number){return lines+' × ▰';}
  function handleKey(event:KeyboardEvent<HTMLDivElement>){
    if(!gameKey(event,paused))return;
    const action=blockKeys[event.key];
    if(action){event.preventDefault();if(!event.repeat||action!=='drop'&&action!=='rotate')move(action);}
  }
  const delay = Math.max(160, {easy:900,standard:650,hard:430}[difficulty]-state.lines*12);
  useEffect(()=>{
    if(paused) return;
    const timer=window.setInterval(()=>move('down'),delay);
    return()=>window.clearInterval(timer);
  },[paused,delay,move]);
  const falling = new Set(state.piece.shape.map(([x,y])=>(state.piece.y+y)*blockWidth+state.piece.x+x));
  let landingY=state.piece.y;
  while(fits(state.board,{...state.piece,y:landingY+1}))landingY++;
  const ghost=new Set(state.piece.shape.map(([x,y])=>(landingY+y)*blockWidth+state.piece.x+x));
  const label=t('Falling blocks board','Tablero de bloques');
  return <div className="exercise" role="group" aria-label={t('Falling blocks controls','Controles de bloques')} onKeyDown={handleKey}>
    <div className="row"><h2>{t('Clear the rows','Despeja las filas')}</h2><span className="counter">{state.score} pts · {state.lines} {t('rows','filas')}</span></div>
    <div ref={surface} tabIndex={0} role="group" className="board blocks-board" style={{gridTemplateColumns:'repeat('+blockWidth+',1fr)',maxWidth:292}}
      aria-label={label}>
      {Array.from({length:blockWidth*blockHeight},(_,i)=>{
        const value=falling.has(i)?state.piece.color:state.board[Math.floor(i/blockWidth)][i%blockWidth];
        return <span key={i} className="board-cell" style={value?{background:blocks[value],boxShadow:'inset 0 0 0 1px #ffffff35'}:
          ghost.has(i)?{boxShadow:'inset 0 0 0 1px #aaa4e7a6'}:undefined}/>;
      })}
    </div>
    <div className="controls">{([
      ['left','Left','Izquierda',ArrowLeft],['right','Right','Derecha',ArrowRight],['rotate','Rotate','Girar',RotateCw],['down','Down','Abajo',ArrowDown],
    ] as const).map(([action,en,es,Icon])=><button key={action} aria-label={t(en,es)} type="button" style={touchTarget} onClick={()=>move(action)}><Icon aria-hidden="true" size={18} style={{margin:'auto'}}/></button>)}
      <button type="button" style={touchTarget} onClick={()=>move('drop')}>{t('Drop','Soltar')}</button></div>
    <div><button type="button" className="btn secondary" onClick={()=>onFinish(simulation.current.score,tally(simulation.current.lines))}>{t('End run','Terminar partida')}</button></div>
  </div>;
}

export function Reaction({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const delays=useRef(random(seed));
  const paint=useRef(0);
  const pauseStart=useRef<number | null>(null);
  const pad=usePlayFocus<HTMLButtonElement>();
  const [phase,setPhase]=useState<'wait'|'ready'|'early'|'recorded'>('wait');
  const [times,setTimes]=useState<number[]>([]);
  const trials=difficulty==='easy'?2:difficulty==='hard'?5:3;
  useEffect(()=>{
    if(paused||phase!=='wait')return;
    const timer=window.setTimeout(()=>setPhase('ready'),1300+delays.current()*2600);
    return()=>window.clearTimeout(timer);
  },[paused,phase]);
  useLayoutEffect(()=>{
    if(phase==='ready')paint.current=performance.now();
  },[phase]);
  useLayoutEffect(()=>{
    if(paused){pauseStart.current=performance.now();return;}
    if(pauseStart.current!==null){
      paint.current+=performance.now()-pauseStart.current;
      pauseStart.current=null;
    }
  },[paused]);

  function hit(){
    if(paused)return;
    if(phase==='wait'){setPhase('early');return;}
    if(phase==='early'||phase==='recorded'){setPhase('wait');return;}
    const ms=Math.max(1,Math.round(performance.now()-paint.current));
    const next=[...times,ms];
    setTimes(next);
    setPhase('recorded');
    if(next.length===trials){
      const sorted=[...next].sort((a,b)=>a-b);
      const mid=Math.floor(sorted.length/2);
      const median=sorted.length%2 ? sorted[mid] : Math.round((sorted[mid-1]+sorted[mid])/2);
      onFinish(Math.max(0,1000-median),t('Median','Mediana')+' · '+median+' ms');
    }
  }

  return <div className="exercise">
    <h2>{t('React to the signal','Reacciona a la señal')}</h2>
    <span className="counter">{Math.min(times.length+1,trials)} / {trials}</span>
    <button ref={pad} type="button" style={touchTarget} className={'react-pad '+phase} onClick={hit}
      onKeyDown={(event)=>{if(!paused&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&isSpace(event)){event.preventDefault();if(!event.repeat)hit();}}} aria-live="polite">
      {phase==='wait'?t('Wait…','Espera…'):phase==='ready'?t('GO!','¡YA!'):phase==='early'?t('Too early','Demasiado pronto'):times.at(-1)+' ms'}
      <small>{phase==='wait'?t('Hold until the signal changes','Espera a que cambie la señal'):phase==='ready'?t('Tap now','Toca ahora'):t('Tap to continue','Toca para continuar')}</small>
    </button>
  </div>;
}

export function Aim({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const cells=difficulty==='easy'?12:difficulty==='hard'?24:20;
  const duration=difficulty==='easy'?12000:difficulty==='hard'?16000:14000;
  const rng=useRef(random(seed));
  const [target,setTarget]=useState(seed%cells);
  const currentTarget=useRef(target);
  const [hits,setHits]=useState(0);
  const [misses,setMisses]=useState(0);
  const [remaining,setRemaining]=useState(duration);
  const [selected,setSelected]=useState(0);
  const [feedback,setFeedback]=useState<'hit'|'miss'>();
  const firstTile=usePlayFocus<HTMLButtonElement>();
  const tileRefs=useRef<(HTMLButtonElement | null)[]>([]);
  const left=useRef(duration);
  const lastTick=useRef<number | null>(null);
  const ended=useRef(false);
  const tally=useRef({hits:0,misses:0});
  const columns=Math.min(6,Math.ceil(cells/4));

  const finish=useCallback(()=>{
    if(ended.current)return;
    ended.current=true;
    const {hits,misses}=tally.current;
    onFinish(Math.max(0,hits*100-misses*25),hits+'/'+(hits+misses));
  },[onFinish]);
  useEffect(()=>{
    if(paused)return;
    lastTick.current=performance.now();
    const timer=window.setInterval(()=>{
      const now=performance.now();
      left.current=Math.max(0,left.current-(now-(lastTick.current??now)));
      lastTick.current=now;
      setRemaining(left.current);
      if(left.current<=0){window.clearInterval(timer);finish();}
    },100);
    return()=>{
      window.clearInterval(timer);
      if(lastTick.current!==null)left.current=Math.max(0,left.current-(performance.now()-lastTick.current));
      lastTick.current=null;
    };
  },[paused,finish]);
  function shoot(index:number,now:number){
    if(paused||ended.current)return;
    const elapsed=lastTick.current===null?0:Math.max(0,now-lastTick.current);
    if(left.current<=elapsed){finish();return;}
    if(index===currentTarget.current){
      tally.current.hits++;
      setHits(tally.current.hits);
      const next=(index+1+Math.floor(rng.current()*(cells-1)))%cells;
      currentTarget.current=next;
      setTarget(next);setFeedback('hit');
    }else{
      tally.current.misses++;setMisses(tally.current.misses);setFeedback('miss');
    }
  }
  function focusTile(event:KeyboardEvent<HTMLButtonElement>,index:number){
    if(!gameKey(event,paused))return;
    const column=index%columns;
    const next=event.key==='ArrowLeft'?index-(column>0?1:0):event.key==='ArrowRight'?index+(column<columns-1?1:0):
      event.key==='ArrowUp'?index-columns:event.key==='ArrowDown'?index+columns:null;
    if(next===null)return;
    event.preventDefault();
    if(next>=0&&next<cells)tileRefs.current[next]?.focus({preventScroll:true});
  }
  return <div className="exercise">
    <h2>{t('Hit the target','Acierta el blanco')}</h2>
    <span className="counter">{Math.ceil(remaining/1000)} s · {hits} {t('hits','aciertos')} · {misses} {t('misses','fallos')}</span>
    <p role="status" style={{margin:0}}>{feedback==='hit'?t('Hit! Find the new target.','¡Acierto! Busca el nuevo blanco.'):
      feedback==='miss'?t('Miss. Find the crosshair.','Fallo. Busca la mira.'):t('Select the square with the crosshair.','Selecciona la casilla con la mira.')}</p>
    <div className="tile-grid aim-grid" style={{gridTemplateColumns:'repeat('+columns+',1fr)'}} role="group" aria-label={t('Target grid','Cuadrícula de blancos')}>
      {Array.from({length:cells},(_,i)=><button key={i} ref={(button)=>{tileRefs.current[i]=button;if(i===0)firstTile.current=button;}}
        type="button" tabIndex={i===selected?0:-1} className={'tile '+(target===i?'aim-target':'')} style={{touchAction:'manipulation'}}
        onFocus={()=>setSelected(i)} onKeyDown={(event)=>focusTile(event,i)} onClick={(event)=>shoot(i,event.timeStamp)}
        aria-label={target===i?t('Target','Blanco'):t('Empty spot','Casilla vacía')+' '+(i+1)}>{target===i&&<Crosshair aria-hidden="true" size={22}/>}</button>)}
    </div>
    <div><button type="button" className="btn secondary" onClick={finish}>{t('End run','Terminar partida')}</button></div>
  </div>;
}

type Jump = { position:number; velocity:number; next:number; advance:number; turn:number; jumps:number };
const initialJump:Jump={position:35,velocity:1,next:64,advance:0,turn:0,jumps:0};
export function JumpGame({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const rng=useRef(random(seed));
  const simulation=useRef(initialJump);
  const [state,setState]=useState(initialJump);
  const surface=usePlayFocus<HTMLDivElement>();
  function press(){
    if(paused||simulation.current.advance)return;
    simulation.current={...simulation.current,advance:1};
  }
  function handleKey(event:KeyboardEvent<HTMLDivElement>){
    if(gameKey(event,paused)&&isSpace(event)){event.preventDefault();if(!event.repeat)press();}
  }
  const pace={easy:1.1,standard:1.45,hard:1.85}[difficulty];
  useEffect(()=>{
    if(paused)return;
    const timer=window.setInterval(()=>{
      const previous=simulation.current;
      const next={...previous,position:previous.position+previous.velocity*pace,turn:previous.turn+1};
      if(next.position>94||next.position<6)next.velocity*=-1;
      next.position=Math.min(94,Math.max(6,next.position));
      if(next.advance){
        next.advance++;
        if(next.advance===18){
          const landing=next.next+Math.sin(next.turn/35)*9;
          if(Math.abs(next.position-landing)>(difficulty==='hard'?10:14)){
            window.clearInterval(timer);onFinish(next.jumps*120);return;
          }
          next.jumps++;
          next.advance=0;
          next.next=15+Math.floor(rng.current()*69);
        }
      }
      simulation.current=next;
      setState(next);
    },31);
    return()=>window.clearInterval(timer);
  },[paused,pace,difficulty,onFinish]);
  const target=state.next+Math.sin(state.turn/35)*9;
  const bottom=26+(state.advance?Math.sin(state.advance/18*Math.PI)*58:0);
  const label=t('Moving orb and landing pad','Esfera móvil y plataforma de aterrizaje');
  return <div className="exercise" role="group" aria-label={t('Jump controls','Controles de salto')} onKeyDown={handleKey}>
    <div className="row"><h2>{t('Time the landing','Calcula el aterrizaje')}</h2><span className="counter">{state.jumps} {t('jumps','saltos')}</span></div>
    <div ref={surface} tabIndex={0} role="group" className="jump-board" aria-label={label}>
      <div className="jump-track"/><div className="jump-target" style={{left:target+'%'}}/>
      <div className="jump-orb" style={{left:state.position+'%',bottom:bottom+'%'}}><Sparkles size={15}/></div>
    </div>
    <p role="status" style={{margin:0}}>{state.advance?t('In the air…','En el aire…'):
      state.jumps?t('Landed. Line up the next jump.','Buen aterrizaje. Prepara el siguiente salto.'):
      t('Time your jump so the orb lands on the platform.','Calcula el salto para que la esfera caiga sobre la plataforma.')}</p>
    <div className="row"><button className="btn primary" type="button" style={touchTarget} aria-disabled={state.advance>0} onClick={press}>{t('Jump','Saltar')}</button>
      <button className="btn secondary" type="button" onClick={()=>onFinish(simulation.current.jumps*120)}>{t('End run','Terminar partida')}</button></div>
  </div>;
}
