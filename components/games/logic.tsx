'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { ArrowDown, Diamond, Flame, Heart, Moon, Sparkles, Star, Sun, Zap } from 'lucide-react';
import Image from 'next/image';
import { say } from '@/lib/i18n';
import { adjacentTiles, dropTile, makeSudoku, slidingStart } from '@/lib/games/puzzles';
import { random, shuffled } from '@/lib/games/random';
import type { RunProps } from './types';

export function Sudoku({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const { puzzle,solution }=useMemo(()=>makeSudoku(seed,difficulty),[seed,difficulty]);
  const [entries,setEntries]=useState<number[]>(()=>[...puzzle]);
  const [cell,setCell]=useState(puzzle.findIndex((value)=>value===0));
  const [checked,setChecked]=useState(false);
  const boardId=useId();
  const correct=entries.every((value,index)=>value===solution[index]);
  const blanks=puzzle.filter((value)=>!value).length;
  const filled=entries.filter((value,index)=>value&&!puzzle[index]).length;
  const mistakes=checked?entries.filter((value,index)=>value&&!puzzle[index]&&value!==solution[index]).length:0;
  const row=Math.floor(cell/9), column=cell%9;
  const fixed=Boolean(puzzle[cell]);
  const position=(index:number)=>t('Row','Fila')+' '+(Math.floor(index/9)+1)+', '+t('column','columna')+' '+(index%9+1);
  const number=(value:number)=>{
    if(paused||fixed||correct) return;
    setEntries((previous)=>previous.map((old,index)=>index===cell?value:old));
    setChecked(false);
  };
  return <div className="exercise sudoku">
    <h2>{t('Complete the grid','Completa la cuadrícula')}</h2>
    <span className="counter">{filled} / {blanks} {t('filled','completadas')}</span>
    <p id={boardId} className="feedback">{position(cell)} · {fixed?t('Given number; choose a different cell.','Número dado; elige otra casilla.'):t('Select a digit below or type it.','Elige un número abajo o escríbelo.')}</p>
    <div className="tile-grid sudoku-grid" role="group" aria-label={t('Sudoku grid','Cuadrícula de sudoku')}
      aria-describedby={boardId} style={{gridTemplateColumns:'repeat(9,minmax(0,1fr))'}} onKeyDown={(event)=>{
      if(paused||event.altKey||event.ctrlKey||event.metaKey) return;
      const direction=event.key;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(direction)){
        event.preventDefault();
        const nextRow=Math.min(8,Math.max(0,row+(direction==='ArrowDown'?1:direction==='ArrowUp'?-1:0)));
        const nextColumn=Math.min(8,Math.max(0,column+(direction==='ArrowRight'?1:direction==='ArrowLeft'?-1:0)));
        (event.currentTarget.children[nextRow*9+nextColumn] as HTMLElement | undefined)?.focus();
      }else if(/^[1-9]$/.test(direction)||direction==='Backspace'||direction==='Delete'){
        event.preventDefault();
        number(Number(direction)||0);
      }
    }}>
      {entries.map((value,index)=>{
        const thisRow=Math.floor(index/9), thisColumn=index%9;
        const related=thisRow===row||thisColumn===column||Math.floor(thisRow/3)===Math.floor(row/3)&&Math.floor(thisColumn/3)===Math.floor(column/3);
        const wrong=checked&&value!==0&&value!==solution[index];
        return <button type="button" key={index} className={'tile '+(cell===index?'selected ':'')+(puzzle[index]?'given ':'')+(wrong?'wrong':'')}
          aria-pressed={cell===index}
          style={{padding:0,borderRightWidth:(thisColumn===2||thisColumn===5)?3:1,borderBottomWidth:(thisRow===2||thisRow===5)?3:1,
            ...(related&&!wrong&&!puzzle[index]?{background:'color-mix(in srgb,var(--violet) 12%,var(--raised))'}:{}),
            ...(cell===index?{outline:'2px solid currentColor',outlineOffset:-2}:{})}}
          aria-label={position(index)+' · '+(value||t('empty','vacía'))+(puzzle[index]?' · '+t('given','dado'):'')+(wrong?' · '+t('incorrect','incorrecta'):'')}
          tabIndex={index===cell?0:-1} onClick={()=>setCell(index)} onFocus={()=>setCell(index)}>{value||''}</button>;
      })}
    </div>
    <div className="controls" role="group" aria-label={t('Sudoku number pad','Teclado de sudoku')}
      style={{display:'grid',gridTemplateColumns:'repeat(5,minmax(0,1fr))',width:'min(100%,300px)',marginInline:'auto'}}>
      {Array.from({length:9},(_,i)=><button type="button" key={i} style={{minWidth:0,minHeight:44}} disabled={fixed||correct}
        aria-label={t('Enter','Escribir')+' '+(i+1)} onClick={()=>number(i+1)}>{i+1}</button>)}
      <button type="button" style={{minWidth:0,minHeight:44}} disabled={fixed||correct||!entries[cell]}
        aria-label={t('Clear cell','Borrar casilla')} onClick={()=>number(0)}>⌫</button>
    </div>
    <p role="status">{correct?t('Grid solved.','Cuadrícula resuelta.'):checked?mistakes?
      t(mistakes+' incorrect entr'+(mistakes===1?'y is':'ies are')+' marked.',mistakes+(mistakes===1?' casilla incorrecta marcada.':' casillas incorrectas marcadas.')):
      t('Entries so far are correct.','Las casillas rellenadas son correctas.'):''}</p>
    <div>{correct?<button className="btn primary" type="button" onClick={()=>onFinish(blanks*20)}>{t('See results','Ver resultados')}</button>:
      <button className="btn secondary" type="button" disabled={filled===0} onClick={()=>setChecked(true)}>{t('Check entries','Comprobar casillas')}</button>}</div>
  </div>;
}

export function Merge({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const cap=difficulty==='easy'?6:difficulty==='hard'?4:5;
  const maxTurns=difficulty==='easy'?30:difficulty==='hard'?55:42;
  const tiles=useMemo(()=>{const rng=random(seed);return Array.from({length:maxTurns},()=>rng()<.76?2:4);},[seed,maxTurns]);
  const [columns,setColumns]=useState<number[][]>(Array.from({length:5},()=>[]));
  const [turn,setTurn]=useState(0);
  const [score,setScore]=useState(0);
  const [gain,setGain]=useState(0);
  const finished=turn===tiles.length||columns.every((col)=>col.length>=cap&&col.at(-1)!==tiles[turn]);
  function drop(index:number){
    if(paused||finished||columns[index].length>=cap&&columns[index].at(-1)!==tiles[turn]) return;
    const result=dropTile(columns[index],tiles[turn]);
    setColumns(columns.map((old,i)=>i===index?result.column:old));
    setScore(score+result.points);
    setGain(result.points);
    setTurn(turn+1);
  }
  return <div className="exercise">
    <h2>{t('Drop and combine','Suelta y combina')}</h2>
    <span className="counter">{score} pts · {turn} / {tiles.length} · {t('Next','Siguiente')} {finished?'—':tiles[turn]}</span>
    <div className="tile-grid merge-grid" role="group" aria-label={t('Tile columns','Columnas de fichas')}
      style={{gridTemplateColumns:'repeat(5,minmax(0,1fr))'}} onKeyDown={(event)=>{
      if(/^[1-5]$/.test(event.key)&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.repeat){
        event.preventDefault();drop(Number(event.key)-1);
      }
    }}>
      {Array.from({length:cap*5},(_,position)=>{
        const row=cap-1-Math.floor(position/5),col=position%5,value=columns[col][row];
        return <span key={position} className={'tile '+(value?'merge-filled':'')} style={value?{'--level':Math.log2(value)} as React.CSSProperties:undefined}>{value||''}</span>;
      })}
      {columns.map((column,index)=><button className="btn secondary drop-btn" type="button" key={index} onClick={()=>drop(index)}
        style={{minHeight:44,opacity:column.length>=cap&&column.at(-1)!==tiles[turn]&&!finished?0.45:undefined}}
        disabled={finished||column.length>=cap&&column.at(-1)!==tiles[turn]} aria-label={t('Drop in column','Soltar en columna')+' '+(index+1)}>
        <ArrowDown size={16} aria-hidden="true"/><span>{index+1}</span></button>)}
    </div>
    <p className="feedback" role="status">{finished?t('Run complete.','Partida completada.'):gain>0?t('Chain: +'+gain+' points.','Cadena: +'+gain+' puntos.'):
      t('Choose a column. Press 1–5 while the board controls are focused.','Elige una columna. Pulsa 1–5 con el foco en los controles del tablero.')}</p>
    <div><button className="btn primary" type="button" onClick={()=>onFinish(score)}>{finished?t('See results','Ver resultados'):t('End run','Terminar partida')}</button></div>
  </div>;
}

const symbols=[Sun,Moon,Star,Diamond,Heart,Flame,Sparkles,Zap];
const symbolNames=[['Sun','Sol'],['Moon','Luna'],['Star','Estrella'],['Diamond','Diamante'],['Heart','Corazón'],['Flame','Llama'],['Sparkles','Chispas'],['Bolt','Rayo']];
export function Memory({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const count=difficulty==='easy'?4:difficulty==='hard'?8:6;
  const deck=useMemo(()=>shuffled(Array.from({length:count*2},(_,i)=>i%count),random(seed)),[count,seed]);
  const [revealed,setRevealed]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [moves,setMoves]=useState(0);
  const [active,setActive]=useState(0);
  const [feedback,setFeedback]=useState<'choose'|'pair'|'miss'>('choose');
  const grid=useRef<HTMLDivElement>(null);
  const boardId=useId();
  const waiting=revealed.length===2;
  const done=matched.length===deck.length;
  function reveal(index:number){
    if(paused||waiting||matched.includes(index)||revealed.includes(index)) return;
    if(revealed.length===0){setRevealed([index]);setFeedback('choose');return;}
    setMoves(moves+1);
    if(deck[index]===deck[revealed[0]]) {
      setMatched([...matched,...revealed,index]);setRevealed([]);setFeedback('pair');
    }else{
      setRevealed([...revealed,index]);setFeedback('miss');
    }
  }
  function hide(){
    setRevealed([]);setFeedback('choose');
    (grid.current?.children[active] as HTMLElement|undefined)?.focus({preventScroll:true});
  }
  return <div className="exercise">
    <h2>{t('Find the pairs','Encuentra las parejas')}</h2><span className="counter">{moves} {t('moves','movimientos')} · {matched.length/2} / {count}</span>
    <div ref={grid} className="tile-grid" role="group" aria-label={t('Memory board','Tablero de memoria')}
      aria-describedby={boardId} style={{gridTemplateColumns:'repeat(4,minmax(0,1fr))'}} onKeyDown={(event)=>{
      if(paused||event.altKey||event.ctrlKey||event.metaKey) return;
      if(waiting&&(event.key==='Enter'||event.key===' ')){event.preventDefault();hide();return;}
      if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const row=Math.floor(active/4), column=active%4;
      const nextRow=Math.min(deck.length/4-1,Math.max(0,row+(event.key==='ArrowDown'?1:event.key==='ArrowUp'?-1:0)));
      const nextColumn=Math.min(3,Math.max(0,column+(event.key==='ArrowRight'?1:event.key==='ArrowLeft'?-1:0)));
      (event.currentTarget.children[nextRow*4+nextColumn] as HTMLElement|undefined)?.focus();
    }}>{deck.map((symbol,index)=>{
      const Symbol=symbols[symbol];
      const isMatch=matched.includes(index);
      const visible=isMatch||revealed.includes(index);
      return <button key={index} type="button" onClick={()=>{setActive(index);reveal(index);}} aria-disabled={waiting||visible}
        className={'tile '+(isMatch?'right':visible?(waiting?'wrong':'selected'):'')} tabIndex={active===index?0:-1}
        onFocus={()=>setActive(index)}
        aria-label={t('Tile','Ficha')+' '+(index+1)+(visible?' · '+t(...symbolNames[symbol] as [string,string]):'')+(isMatch?' · '+t('matched','emparejada'):'')}>
        {visible?<Symbol size={25} aria-hidden="true"/>:<span aria-hidden="true">?</span>}</button>;
    })}</div>
    <p id={boardId} className="feedback" role="status">{done?t('All pairs found.','Todas las parejas encontradas.'):
      feedback==='miss'?t('Not a match. Look at both tiles, then cover them to continue.','No coinciden. Mira las dos fichas y tápalas para continuar.'):
      feedback==='pair'?t('Match! Choose another tile.','¡Pareja! Elige otra ficha.'):
      revealed.length===1?t('Choose a second tile.','Elige la segunda ficha.'):t('Choose a tile to turn it over.','Elige una ficha para darle la vuelta.')}</p>
    {waiting&&<div><button className="btn secondary" type="button" onClick={hide}>{t('Turn tiles back','Volver a tapar')}</button></div>}
    {done&&<div><button className="btn primary" type="button" onClick={()=>onFinish(Math.max(count*20,count*150-moves*15))}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}

export function SlidingPuzzle({ locale, seed, difficulty, paused, onFinish }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='hard'?4:3;
  const [cells,setCells]=useState(()=>slidingStart(size,seed));
  const [moves,setMoves]=useState(0);
  const grid=useRef<HTMLDivElement>(null);
  const hintId=useId();
  const hole=cells.indexOf(cells.length-1);
  const done=cells.every((value,index)=>value===index);
  const good=new Set(adjacentTiles(hole,size));
  const art='/art/globe.webp';
  function move(index:number){
    if(paused||done||!good.has(index)) return;
    const next=[...cells];
    [next[hole],next[index]]=[next[index],next[hole]];
    setCells(next);setMoves(moves+1);
    grid.current?.focus({preventScroll:true});
  }
  return <div className="exercise">
    <h2>{t('Restore the picture','Reconstruye la imagen')}</h2><span className="counter">{moves} {t('moves','movimientos')}</span>
    <details><summary>{t('Reference image','Imagen de referencia')}</summary><Image src={art} width={112} height={112} alt={t('Globe and flag pennants','Globo y guirnalda de banderas')}/></details>
    <p id={hintId} className="feedback">{done?t('Picture restored.','Imagen reconstruida.'):
      t('Slide a highlighted tile into the gap, or use the arrow keys to move the gap.','Desliza una ficha marcada al hueco o usa las flechas para mover el hueco.')}</p>
    <div ref={grid} className="tile-grid" role="group" tabIndex={0} aria-label={t('Sliding puzzle board','Tablero del rompecabezas')}
      aria-describedby={hintId} style={{gridTemplateColumns:'repeat('+size+',minmax(0,1fr))'}} onKeyDown={(event)=>{
      if(paused||event.altKey||event.ctrlKey||event.metaKey) return;
      const delta={ArrowUp:-size,ArrowDown:size,ArrowLeft:-1,ArrowRight:1}[event.key];
      if(!delta) return;
      event.preventDefault();move(hole+delta);
    }}>
      {cells.map((tile,index)=>index===hole?<span key={index} className="tile absent" role="img" aria-label={t('Empty space','Hueco vacío')}/>:
        <button type="button" className={'tile slide-tile '+(!done&&good.has(index)?'selected':'')} key={index} onClick={()=>move(index)} disabled={!good.has(index)||done}
          aria-label={t('Tile','Ficha')+' '+(tile+1)} style={{backgroundImage:'url('+art+')',backgroundSize:size*100+'% '+size*100+'%',
            backgroundPosition:((tile%size)/(size-1)*100)+'% '+(Math.floor(tile/size)/(size-1)*100)+'%'}}><span>{tile+1}</span></button>)}
    </div>
    {done&&<div><button className="btn primary" type="button" onClick={()=>onFinish(Math.max(50,1100-moves*10))}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}
