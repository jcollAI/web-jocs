'use client';

import { useMemo, useState } from 'react';
import { ArrowDown, Diamond, Flame, Heart, Moon, Sparkles, Star, Sun, Zap } from 'lucide-react';
import Image from 'next/image';
import { say } from '@/lib/i18n';
import { adjacentTiles, dropTile, makeSudoku, slidingStart } from '@/lib/games/puzzles';
import { random, shuffled } from '@/lib/games/random';
import type { RunProps } from './types';

export function Sudoku({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const { puzzle,solution }=useMemo(()=>makeSudoku(seed,difficulty),[seed,difficulty]);
  const [entries,setEntries]=useState<number[]>(()=>[...puzzle]);
  const [cell,setCell]=useState(puzzle.findIndex((value)=>value===0));
  const [checked,setChecked]=useState(false);
  const correct=entries.every((value,index)=>value===solution[index]);
  const blanks=puzzle.filter((value)=>!value).length;
  const filled=entries.filter((value,index)=>value&&!puzzle[index]).length;
  const number=(value:number)=>{
    if(puzzle[cell]||correct) return;
    record?.('digit',[cell,value]);
    setEntries(entries.map((old,index)=>index===cell?value:old));
    setChecked(false);
  };
  return <div className="exercise sudoku">
    <h2>{t('Complete the grid','Completa la cuadrícula')}</h2>
    <span className="counter">{filled} / {blanks} {t('filled','completadas')}</span>
    <div className="tile-grid sudoku-grid" style={{gridTemplateColumns:'repeat(9,1fr)'}} onKeyDown={(event)=>{
      const move={ArrowUp:-9,ArrowDown:9,ArrowLeft:-1,ArrowRight:1}[event.key];
      if(move){
        event.preventDefault();
        const next = Math.min(80, Math.max(0,cell+move));
        setCell(next);
        (event.currentTarget.children[next] as HTMLElement | undefined)?.focus();
      }else if(/^[1-9]$/.test(event.key)||event.key==='Backspace'||event.key==='Delete'){
        event.preventDefault();
        number(Number(event.key)||0);
      }
    }}>
      {entries.map((value,index)=><button type="button" key={index} className={'tile '+(cell===index?'selected ':'')+(puzzle[index]?'given ':'')+
        (checked&&value&&value!==solution[index]?'wrong':'')} aria-pressed={cell===index}
        style={{borderRightWidth:(index%9===2||index%9===5)?3:1,borderBottomWidth:(Math.floor(index/9)===2||Math.floor(index/9)===5)?3:1}}
        aria-label={t('Row','Fila')+' '+(Math.floor(index/9)+1)+', '+t('column','columna')+' '+(index%9+1)+ ' · '+(value||t('empty','vacía'))}
        tabIndex={index===cell?0:-1} onClick={()=>setCell(index)} onFocus={()=>setCell(index)}>{value||''}</button>)}
    </div>
    <div className="controls">{Array.from({length:9},(_,i)=><button type="button" key={i} onClick={()=>number(i+1)}>{i+1}</button>)}
      <button type="button" aria-label={t('Clear cell','Borrar casilla')} onClick={()=>number(0)}>⌫</button></div>
    <p role="status">{correct?t('Grid solved.','Cuadrícula resuelta.'):checked?t('Incorrect entries are marked.','Las casillas incorrectas están marcadas.'):''}</p>
    <div>{correct?<button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(blanks*20);}}>{t('See results','Ver resultados')}</button>:
      <button className="btn secondary" type="button" onClick={()=>setChecked(true)}>{t('Check entries','Comprobar casillas')}</button>}</div>
  </div>;
}

export function Merge({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const cap=difficulty==='easy'?6:difficulty==='hard'?4:5;
  const maxTurns=difficulty==='easy'?30:difficulty==='hard'?55:42;
  const tiles=useMemo(()=>{const rng=random(seed);return Array.from({length:maxTurns},()=>rng()<.76?2:4);},[seed,maxTurns]);
  const [columns,setColumns]=useState<number[][]>(Array.from({length:5},()=>[]));
  const [turn,setTurn]=useState(0);
  const [score,setScore]=useState(0);
  const finished=turn===tiles.length||columns.every((col)=>col.length>=cap&&col.at(-1)!==tiles[turn]);
  function drop(index:number){
    if(finished||columns[index].length>=cap&&columns[index].at(-1)!==tiles[turn]) return;
    const result=dropTile(columns[index],tiles[turn]);
    record?.('drop',index);
    setColumns(columns.map((old,i)=>i===index?result.column:old));
    setScore(score+result.points);
    setTurn(turn+1);
  }
  return <div className="exercise">
    <h2>{t('Drop and combine','Suelta y combina')}</h2>
    <span className="counter">{score} pts · {turn} / {tiles.length} · {t('Next','Siguiente')} {finished?'—':tiles[turn]}</span>
    <div className="tile-grid merge-grid" style={{gridTemplateColumns:'repeat(5,1fr)'}}>
      {Array.from({length:cap*5},(_,position)=>{
        const row=cap-1-Math.floor(position/5),col=position%5,value=columns[col][row];
        return <span key={position} className={'tile '+(value?'merge-filled':'')} style={value?{'--level':Math.log2(value)} as React.CSSProperties:undefined}>{value||''}</span>;
      })}
      {columns.map((column,index)=><button className="btn secondary drop-btn" type="button" key={index} onClick={()=>drop(index)}
        disabled={finished||column.length>=cap&&column.at(-1)!==tiles[turn]} aria-label={t('Drop in column','Soltar en columna')+' '+(index+1)}><ArrowDown size={17}/></button>)}
    </div>
    <div><button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(score);}}>{finished?t('See results','Ver resultados'):t('End run','Terminar partida')}</button></div>
  </div>;
}

const symbols=[Sun,Moon,Star,Diamond,Heart,Flame,Sparkles,Zap];
const symbolNames=[['Sun','Sol'],['Moon','Luna'],['Star','Estrella'],['Diamond','Diamante'],['Heart','Corazón'],['Flame','Llama'],['Sparkles','Chispas'],['Bolt','Rayo']];
export function Memory({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const count=difficulty==='easy'?4:difficulty==='hard'?8:6;
  const deck=useMemo(()=>shuffled(Array.from({length:count*2},(_,i)=>i%count),random(seed)),[count,seed]);
  const [revealed,setRevealed]=useState<number[]>([]);
  const [matched,setMatched]=useState<number[]>([]);
  const [moves,setMoves]=useState(0);
  const done=matched.length===deck.length;
  function reveal(index:number){
    if(revealed.length===2||matched.includes(index)||revealed.includes(index)) return;
    record?.('flip',index);
    if(revealed.length===0){setRevealed([index]);return;}
    setMoves(moves+1);
    if(deck[index]===deck[revealed[0]]) {setMatched([...matched,...revealed,index]);setRevealed([]);}
    else setRevealed([...revealed,index]);
  }
  return <div className="exercise">
    <h2>{t('Find the pairs','Encuentra las parejas')}</h2><span className="counter">{moves} {t('moves','movimientos')} · {matched.length/2} / {count}</span>
    <div className="tile-grid" style={{gridTemplateColumns:'repeat(4,1fr)'}}>{deck.map((symbol,index)=>{
      const Symbol=symbols[symbol];
      const visible=matched.includes(index)||revealed.includes(index);
      return <button key={index} type="button" onClick={()=>reveal(index)} disabled={matched.includes(index)||revealed.includes(index)}
        className={'tile '+(matched.includes(index)?'right':visible?'selected':'')}
        aria-label={t('Tile','Ficha')+' '+(index+1)+(visible?' · '+t(...symbolNames[symbol] as [string,string]):'')}>
        {visible?<Symbol size={25}/>:<span>?</span>}</button>;
    })}</div>
    {revealed.length===2&&<div><button className="btn secondary" type="button" onClick={()=>{if(revealed.length===2){record?.('hide');setRevealed([]);}}}>{t('Turn tiles back','Volver a tapar')}</button></div>}
    {done&&<div><button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(Math.max(count*20,count*150-moves*15));}}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}

export function SlidingPuzzle({ locale, seed, difficulty, onFinish, record }: RunProps) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const size=difficulty==='hard'?4:3;
  const [cells,setCells]=useState(()=>slidingStart(size,seed));
  const [moves,setMoves]=useState(0);
  const hole=cells.indexOf(cells.length-1);
  const done=cells.every((value,index)=>value===index);
  const good=new Set(adjacentTiles(hole,size));
  const art='/art/globe.webp';
  function move(index:number){
    if(done||!good.has(index)) return;
    record?.('slide',index);
    const next=[...cells];
    [next[hole],next[index]]=[next[index],next[hole]];
    setCells(next);setMoves(moves+1);
  }
  return <div className="exercise">
    <h2>{t('Restore the picture','Reconstruye la imagen')}</h2><span className="counter">{moves} {t('moves','movimientos')}</span>
    <details><summary>{t('Reference image','Imagen de referencia')}</summary><Image src={art} width={112} height={112} alt={t('Globe and flag pennants','Globo y guirnalda de banderas')}/></details>
    <div className="tile-grid" style={{gridTemplateColumns:'repeat('+size+',1fr)'}}>
      {cells.map((tile,index)=>index===hole?<span key={index} className="tile"/>:
        <button type="button" className="tile slide-tile" key={index} onClick={()=>move(index)} disabled={!good.has(index)||done}
          aria-label={t('Tile','Ficha')+' '+(tile+1)} style={{backgroundImage:'url('+art+')',backgroundSize:size*100+'% '+size*100+'%',
            backgroundPosition:((tile%size)/(size-1)*100)+'% '+(Math.floor(tile/size)/(size-1)*100)+'%'}}><span>{tile+1}</span></button>)}
    </div>
    {done&&<div><button className="btn primary" type="button" onClick={()=>{record?.('finish');onFinish(Math.max(50,1100-moves*10));}}>{t('See results','Ver resultados')}</button></div>}
  </div>;
}
