'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, RotateCw, Sparkles } from 'lucide-react';
import { say } from '@/lib/i18n';
import { blockHeight, blockStart, blockWidth, moveBlock, snakeSize, snakeStart, snakeStep, type Direction } from '@/lib/games/arcade';
import { random } from '@/lib/games/random';
import { normalRequest } from '@/lib/games/normal-rank-client';
import type { RunProps } from './types';

const keys: Record<string,Direction> = { ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right' };
const arrows = { up:ArrowUp, down:ArrowDown, left:ArrowLeft, right:ArrowRight };

function useKeys(enabled: boolean, press: (event: KeyboardEvent) => void) {
  useEffect(() => {
    if(!enabled) return;
    const handler=(event:KeyboardEvent)=>{
      if(event.ctrlKey||event.altKey||event.metaKey||event.target instanceof HTMLInputElement||event.target instanceof HTMLSelectElement||event.target instanceof HTMLTextAreaElement) return;
      press(event);
    };
    window.addEventListener('keydown',handler);
    return()=>window.removeEventListener('keydown',handler);
  },[enabled,press]);
}

export function SnakeGame({ locale, seed, difficulty, paused, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const [state,setState]=useState(snakeStart);
  const simulation=useRef(snakeStart());
  const rng=useRef(random(seed));
  const direction=useRef<Direction>('right');
  const initialTouch=useRef<[number,number] | undefined>(undefined);
  const interval={easy:245,standard:182,hard:117}[difficulty];
  const steer=(move:Direction)=>{direction.current=move;};
  useKeys(!paused,useCallback((event)=>{
    const move=keys[event.key];
    if(move){event.preventDefault();steer(move);}
  },[]));
  useEffect(()=>{
    if(paused)return;
    const timer=window.setInterval(()=>{
      record?.('tick',direction.current);
      const next=snakeStep(simulation.current,direction.current,rng.current);
      simulation.current=next;
      setState(next);
      if(next.ended){window.clearInterval(timer);onFinish(next.score);}
    },interval);
    return()=>window.clearInterval(timer);
  },[paused,onFinish,interval,record]);
  const parts=new Set(state.body.map(([x,y])=>y*snakeSize+x));
  const head=state.body[0][1]*snakeSize+state.body[0][0];
  const spark=state.spark[1]*snakeSize+state.spark[0];
  return <div className="exercise">
    <div className="row"><h2>{t('Collect sparks','Atrapa chispas')}</h2><span className="counter">{state.score} pts</span></div>
    <div className="board arcade-board snake-board" style={{gridTemplateColumns:'repeat('+snakeSize+',1fr)'}}
      aria-label={t('Snake board','Tablero de serpiente')}
      onPointerDown={(event)=>{initialTouch.current=[event.clientX,event.clientY];event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerUp={(event)=>{if(!initialTouch.current)return;const [x,y]=initialTouch.current;
        const dx=event.clientX-x,dy=event.clientY-y;initialTouch.current=undefined;
        if(Math.max(Math.abs(dx),Math.abs(dy))>12)steer(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
      }}>
      {Array.from({length:snakeSize**2},(_,i)=><span key={i} className={'board-cell '+(i===head?'snake-head':parts.has(i)?'snake-body':i===spark?'snake-spark':'')}/>)}
    </div>
    <div className="controls">{(['left','up','down','right'] as const).map((move,index)=>{
      const Icon=arrows[move];
      return <button key={move} type="button" aria-label={t(move,['Izquierda','Arriba','Abajo','Derecha'][index])} onClick={()=>steer(move)}><Icon size={19} style={{margin:'auto'}}/></button>;
    })}</div>
    <div><button type="button" className="btn secondary" onClick={()=>{record?.('finish');onFinish(state.score);}}>{t('End run','Terminar partida')}</button></div>
  </div>;
}

const blocks = ['#143441','#7457e7','#248b6d','#e68748','#dc4ca3','#197eb2'];
type BlockMove=Parameters<typeof moveBlock>[1];
const blockKeys:Record<string,BlockMove>={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',ArrowUp:'rotate',' ':'drop'};
export function FallingBlocks({ locale, seed, difficulty, paused, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const rng=useRef(random(seed));
  const [state,setState]=useState(()=>blockStart(random(seed)));
  const simulation=useRef(state);
  const move=useCallback((action:BlockMove)=>{
    record?.('block',action);
    const next = moveBlock(simulation.current,action,rng.current);
    simulation.current=next;
    setState(next);
    if(next.ended)onFinish(next.score,tally(next.lines));
  },[onFinish,record]);
  function tally(lines:number){return lines+' × ▰';}
  useKeys(!paused,useCallback((event)=>{
    const action=blockKeys[event.key];
    if(action){event.preventDefault();move(action);}
  },[move]));
  const delay = Math.max(160, {easy:900,standard:650,hard:430}[difficulty]-state.lines*12);
  useEffect(()=>{
    if(paused) return;
    const timer=window.setInterval(()=>move('down'),delay);
    return()=>window.clearInterval(timer);
  },[paused,delay,move]);
  const falling = new Set(state.piece.shape.map(([x,y])=>(state.piece.y+y)*blockWidth+state.piece.x+x));
  return <div className="exercise">
    <div className="row"><h2>{t('Clear the rows','Despeja las filas')}</h2><span className="counter">{state.score} pts · {state.lines} {t('rows','filas')}</span></div>
    <div className="board blocks-board" style={{gridTemplateColumns:'repeat('+blockWidth+',1fr)',maxWidth:292}} aria-label={t('Falling blocks board','Tablero de bloques')}>
      {Array.from({length:blockWidth*blockHeight},(_,i)=>{
        const value=falling.has(i)?state.piece.color:state.board[Math.floor(i/blockWidth)][i%blockWidth];
        return <span key={i} className="board-cell" style={value?{background:blocks[value],boxShadow:'inset 0 0 0 1px #ffffff35'}:undefined}/>;
      })}
    </div>
    <div className="controls">{([
      ['left','Left','Izquierda',ArrowLeft],['right','Right','Derecha',ArrowRight],['rotate','Rotate','Girar',RotateCw],['down','Down','Abajo',ArrowDown],
    ] as const).map(([action,en,es,Icon])=><button key={action} aria-label={t(en,es)} type="button" onClick={()=>move(action)}><Icon size={18} style={{margin:'auto'}}/></button>)}
      <button type="button" onClick={()=>move('drop')}>{t('Drop','Soltar')}</button></div>
    <div><button type="button" className="btn secondary" onClick={()=>{record?.('finish');onFinish(state.score,tally(state.lines));}}>{t('End run','Terminar partida')}</button></div>
  </div>;
}

export function Reaction(props:RunProps){
  return props.rankedRunId?<RankedReaction {...props} run={props.rankedRunId}/>:<LocalReaction {...props}/>;
}

function RankedReaction({locale,paused,run,onFinishVerified}:RunProps & {run:string}){
  const t=(en:string,es:string)=>say(locale,en,es);
  const [phase,setPhase]=useState<'wait'|'ready'|'early'|'recorded'|'error'>('wait');
  const [times,setTimes]=useState<number[]>([]);
  const readyTimer=useRef<number|undefined>(undefined),pending=useRef(false),active=useRef(true);
  const arm=useCallback(async()=>{
    if(pending.current||!active.current)return;
    pending.current=true;
    window.clearTimeout(readyTimer.current);
    const data=await normalRequest({action:'reaction-arm',game:'reaction-test',run});
    pending.current=false;
    if(!active.current)return;
    if(typeof data?.waitMs!=='number'){setPhase('error');return;}
    setPhase('wait');
    readyTimer.current=window.setTimeout(()=>setPhase('ready'),data.waitMs);
  },[run]);
  useEffect(()=>{
    active.current=true;
    const frame=requestAnimationFrame(()=>void arm());
    return ()=>{active.current=false;cancelAnimationFrame(frame);window.clearTimeout(readyTimer.current);};
  },[arm]);
  async function hit(){
    if(paused||pending.current)return;
    if(phase==='early'||phase==='recorded'||phase==='error'){void arm();return;}
    pending.current=true;
    window.clearTimeout(readyTimer.current);
    const data=await normalRequest({action:'reaction-hit',game:'reaction-test',run});
    pending.current=false;
    if(!active.current)return;
    if(data?.early){setPhase('early');return;}
    if(typeof data?.ms!=='number'){setPhase('error');return;}
    setTimes(previous=>[...previous,data.ms]);
    setPhase('recorded');
    if(data.saved&&Number.isInteger(data.score)&&Number.isInteger(data.median))
      onFinishVerified?.(data.score,t('Median','Mediana')+' · '+data.median+' ms');
  }
  useKeys(!paused,(event)=>{if(event.code==='Space'&&!event.repeat){event.preventDefault();void hit();}});
  return <div className="exercise">
    <h2>{t('React to the signal','Reacciona a la señal')}</h2>
    <span className="counter">{Math.min(times.length+1,3)} / 3</span>
    <button type="button" className={'react-pad '+phase} onClick={()=>void hit()} aria-live="polite">
      {phase==='wait'?t('Wait…','Espera…'):phase==='ready'?t('GO!','¡YA!'):phase==='early'?t('Too early','Demasiado pronto'):
        phase==='error'?t('Try again','Reintentar'):times.at(-1)+' ms'}
      <small>{phase==='wait'?t('Hold until the signal changes','Espera a que cambie la señal'):phase==='ready'?t('Tap now','Toca ahora'):t('Tap to continue','Toca para continuar')}</small>
    </button>
  </div>;
}

function LocalReaction({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const delays=useRef(random(seed));
  const paint=useRef(0);
  const [phase,setPhase]=useState<'wait'|'ready'|'early'|'recorded'>('wait');
  const [times,setTimes]=useState<number[]>([]);
  const trials=difficulty==='easy'?2:difficulty==='hard'?5:3;
  useEffect(()=>{
    if(paused||phase!=='wait')return;
    const timer=window.setTimeout(()=>{
      paint.current=performance.now();
      setPhase('ready');
    },1300+delays.current()*2600);
    return()=>window.clearTimeout(timer);
  },[paused,phase]);

  function hit(){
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
  useKeys(!paused,(event)=>{if(event.code==='Space'&&!event.repeat){event.preventDefault();hit();}});
  return <div className="exercise">
    <h2>{t('React to the signal','Reacciona a la señal')}</h2>
    <span className="counter">{Math.min(times.length+1,trials)} / {trials}</span>
    <button type="button" className={'react-pad '+phase} onClick={hit} aria-live="polite">
      {phase==='wait'?t('Wait…','Espera…'):phase==='ready'?t('GO!','¡YA!'):phase==='early'?t('Too early','Demasiado pronto'):times.at(-1)+' ms'}
      <small>{phase==='wait'?t('Hold until the signal changes','Espera a que cambie la señal'):phase==='ready'?t('Tap now','Toca ahora'):t('Tap to continue','Toca para continuar')}</small>
    </button>
  </div>;
}

export function Aim({ locale, seed, difficulty, paused, ranked, record, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const cells=difficulty==='easy'?12:difficulty==='hard'?24:20;
  const duration=difficulty==='easy'?12000:difficulty==='hard'?16000:14000;
  const rng=useRef(random(seed));
  const [target,setTarget]=useState(seed%cells);
  const currentTarget=useRef(target);
  const [hits,setHits]=useState(0);
  const [misses,setMisses]=useState(0);
  const [remaining,setRemaining]=useState(duration);
  const left=useRef(duration);
  const tally=useRef({hits:0,misses:0});
  const ready=useRef(false);
  const ended=useRef(false);
  const lastTick=useRef<number | null>(null);
  const lastShot=useRef(-Infinity);
  const begin=useCallback(()=>{
    if(ready.current)return;
    ready.current=true;
    if(ranked)record?.('timed-start');
  },[ranked,record]);
  const finish=useCallback((reason:'manual'|'timeout')=>{
    if(paused||ended.current)return;
    begin();
    ended.current=true;
    if(ranked)record?.('aim-end',reason);
    const {hits,misses}=tally.current;
    onFinish(Math.max(0,hits*100-misses*25),hits+'/'+(hits+misses));
  },[begin,paused,ranked,record,onFinish]);
  useEffect(()=>{
    if(paused||ended.current)return;
    begin();
    lastTick.current=performance.now();
    const timer=window.setInterval(()=>{
      const now=performance.now();
      left.current=Math.max(0,left.current-(now-(lastTick.current??now)));
      lastTick.current=now;
      setRemaining(left.current);
      if(left.current<=0){window.clearInterval(timer);finish('timeout');}
    },100);
    return()=>{
      window.clearInterval(timer);
      if(lastTick.current!==null)left.current=Math.max(0,left.current-(performance.now()-lastTick.current));
      lastTick.current=null;
    };
  },[begin,paused,finish]);
  function shoot(index:number,now:number){
    if(paused||ended.current)return;
    begin();
    if(left.current<=Math.max(0,now-(lastTick.current??now))){finish('timeout');return;}
    if(ranked&&now-lastShot.current<70)return;
    lastShot.current=now;
    if(ranked)record?.('aim-hit',index);
    if(index===currentTarget.current){
      tally.current.hits++;
      setHits(tally.current.hits);
      const next=(index+1+Math.floor(rng.current()*(cells-1)))%cells;
      currentTarget.current=next;
      setTarget(next);
    }else{tally.current.misses++;setMisses(tally.current.misses);}
  }
  return <div className="exercise">
    <h2>{t('Hit the target','Acierta el blanco')}</h2>
    <span className="counter">{Math.ceil(remaining/1000)} s · {hits} {t('hits','aciertos')} · {misses} {t('misses','fallos')}</span>
    <div className="tile-grid aim-grid" style={{gridTemplateColumns:'repeat('+Math.min(6,Math.ceil(cells/4))+',1fr)'}}>
      {Array.from({length:cells},(_,i)=><button key={i} type="button" className={'tile '+(target===i?'aim-target':'')} onClick={(event)=>shoot(i,event.timeStamp)}
        aria-label={target===i?t('Target','Blanco'):t('Empty spot','Casilla vacía')+' '+(i+1)}>{target===i&&<Crosshair size={26}/>}</button>)}
    </div>
    <div><button type="button" className="btn secondary" onClick={()=>finish('manual')}>{t('End run','Terminar partida')}</button></div>
  </div>;
}

type Jump = { position:number; velocity:number; next:number; advance:number; turn:number; jumps:number };
const initialJump:Jump={position:35,velocity:1,next:64,advance:0,turn:0,jumps:0};
export function JumpGame({ locale, seed, difficulty, paused, ranked, record, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const rng=useRef(random(seed));
  const simulation=useRef(initialJump);
  const [state,setState]=useState(initialJump);
  const ready=useRef(false);
  const ended=useRef(false);
  const begin=useCallback(()=>{
    if(ready.current)return;
    ready.current=true;
    if(ranked)record?.('timed-start');
  },[ranked,record]);
  const finish=useCallback((result:Jump)=>{
    if(paused||ended.current)return;
    begin();
    ended.current=true;
    if(ranked)record?.('orb-end',result.turn);
    onFinish(result.jumps*120);
  },[begin,paused,ranked,record,onFinish]);
  const press=useCallback(()=>{
    if(paused||ended.current||simulation.current.advance)return;
    begin();
    if(ranked)record?.('orb-jump',simulation.current.turn);
    simulation.current={...simulation.current,advance:1};
  },[begin,paused,ranked,record]);
  useKeys(!paused,useCallback((event)=>{
    if(event.code==='Space'&&!event.repeat){event.preventDefault();press();}
  },[press]));
  const pace={easy:1.1,standard:1.45,hard:1.85}[difficulty];
  useEffect(()=>{
    if(paused||ended.current)return;
    begin();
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
            window.clearInterval(timer);finish(next);return;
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
  },[begin,paused,pace,difficulty,finish]);
  const target=state.next+Math.sin(state.turn/35)*9;
  const bottom=26+(state.advance?Math.sin(state.advance/18*Math.PI)*58:0);
  return <div className="exercise">
    <div className="row"><h2>{t('Time the landing','Calcula el aterrizaje')}</h2><span className="counter">{state.jumps} {t('jumps','saltos')}</span></div>
    <div className="jump-board" aria-label={t('Moving orb and landing pad','Esfera móvil y plataforma de aterrizaje')}>
      <div className="jump-track"/><div className="jump-target" style={{left:target+'%'}}/>
      <div className="jump-orb" style={{left:state.position+'%',bottom:bottom+'%'}}><Sparkles size={15}/></div>
    </div>
    <div className="row"><button className="btn primary" type="button" onClick={press}>{t('Jump','Saltar')}</button>
      <button className="btn secondary" type="button" onClick={()=>finish(simulation.current)}>{t('End run','Terminar partida')}</button></div>
  </div>;
}
