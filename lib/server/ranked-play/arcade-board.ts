import {createHmac} from 'node:crypto';
import {blockHeight, blockStart, blockWidth, directions, moveBlock, snakeSize, snakeStart, snakeStep,
  type BlockState, type Direction, type Snake} from '@/lib/games/arcade';
import type {RankBoard,RankContext,RankCell,RankedEngine} from '@/lib/games/ranked-play';
import {say} from '@/lib/i18n';

type SnakeRun={game:Snake; nextTick:number; queued:Direction; steps:number; sparks:number; lastInput:number};
type BlockRun={game:BlockState; nextTick:number; placed:number; lastInput:number};
type BlockMove=Parameters<typeof moveBlock>[1];
const SNAKE_TICK=700;
const INPUT_MS=65;
const snakeInputs:Direction[]=['left','up','down','right'];
const blockInputs:BlockMove[]=['left','right','rotate','down','drop'];
const lockedTones:RankCell['tone'][]=['muted','accent','good','bad','active','accent'];
const delayBlock=(lines:number)=>Math.max(260,805-lines*12);
const t=(c:RankContext,en:string,es:string)=>say(c.locale,en,es);

/** One server-seeded draw per new spark/piece; steering and packet arrival do not reseed either stream. */
function draw(c:RankContext,kind:string,n:number){
  const key=Buffer.alloc(4);
  key.writeUInt32BE(c.seed>>>0);
  return ()=>createHmac('sha256',key).update(kind+':'+n).digest().readUInt32BE(0)/2**32;
}
function isOpposite(a:Direction,b:Direction){
  const [ax,ay]=directions[a], [bx,by]=directions[b];
  return ax===-bx&&ay===-by;
}
function advanceSnake(state:SnakeRun,c:RankContext):SnakeRun{
  let next={...state};
  // Elapsed server time moves the board even when a client stops polling or withholds a packet.
  // An uninterrupted straight traversal must reach a board edge within snakeSize steps.
  for(let n=0;n<snakeSize&&!next.game.ended&&c.now>=next.nextTick;n++){
    const game=snakeStep(next.game,next.queued,draw(c,'ranked-snake',next.sparks));
    next={...next,game,steps:next.steps+1,nextTick:next.nextTick+SNAKE_TICK,
      sparks:next.sparks+Number(game.score>next.game.score)};
  }
  return next;
}
const finishSnake=(next:SnakeRun)=>({state:next,result:{score:next.game.score,correct:next.sparks}});

const snake:RankedEngine<SnakeRun>={
  metric:'points',
  start(c){return {game:snakeStart(),nextTick:c.now+SNAKE_TICK,queued:'right',steps:0,sparks:0,lastInput:c.now-INPUT_MS};},
  view(s,c):RankBoard{
    const {game}=s, occupied=new Set(game.body.map(([x,y])=>y*snakeSize+x));
    const [hx,hy]=game.body[0], head=hy*snakeSize+hx;
    const [sx,sy]=game.spark, spark=sy*snakeSize+sx;
    const cells=Array.from({length:snakeSize**2},(_,i):RankCell=>{
      if(i===head)return {label:'●',tone:'active',aria:t(c,'Snake head','Cabeza de serpiente')};
      if(occupied.has(i))return {label:'•',tone:'good',aria:t(c,'Snake body','Cuerpo de serpiente')};
      if(i===spark)return {label:'✦',tone:'accent',aria:t(c,'Spark','Chispa')};
      return {label:'',tone:'muted'};
    });
    const buttons=[
      {label:'←',aria:t(c,'Left','Izquierda'),value:'left',keys:['ArrowLeft','a','A']},
      {label:'↑',aria:t(c,'Up','Arriba'),value:'up',keys:['ArrowUp','w','W']},
      {label:'↓',aria:t(c,'Down','Abajo'),value:'down',keys:['ArrowDown','s','S']},
      {label:'→',aria:t(c,'Right','Derecha'),value:'right',keys:['ArrowRight','d','D']},
      {label:t(c,'End run','Terminar partida'),value:'end',disabled:s.steps===0},
    ];
    return {prompt:t(c,'Collect sparks','Atrapa chispas'),detail:t(c,`${game.score} points · ${s.sparks} sparks`,`${game.score} puntos · ${s.sparks} chispas`),
      grid:{columns:snakeSize,cells},buttons,auto:{value:'tick',delayMs:Math.max(10,s.nextTick-c.now)}};
  },
  step(state,value,c){
    if(state.game.ended||c.now<c.started||
      (!snakeInputs.includes(value as Direction)&&value!=='tick'&&value!=='end'))return null;
    const s=advanceSnake(state,c);
    if(s.game.ended)return finishSnake(s);
    if(value==='tick')return {state:s};
    if(value==='end')return s.steps>0?finishSnake(s):null;
    const typed=value as Direction;
    // At most one legal choice per control spacing, no reversal against the active direction.
    if(c.now-s.lastInput<INPUT_MS||isOpposite(typed,s.game.direction))return {state:s};
    return {state:{...s,queued:typed,lastInput:c.now}};
  },
};

function applyBlock(s:BlockRun,action:BlockMove,c:RankContext):BlockRun{
  const game=moveBlock(s.game,action,draw(c,'ranked-blocks',s.placed+1));
  return {...s,game,placed:s.placed+Number(game.score>s.game.score)};
}
function advanceBlocks(state:BlockRun,c:RankContext):BlockRun{
  let s={...state};
  for(let n=0;n<blockHeight**2&&!s.game.ended&&c.now>=s.nextTick;n++){
    s=applyBlock(s,'down',c);
    s.nextTick+=delayBlock(s.game.lines);
  }
  return s;
}
const finishBlock=(s:BlockRun)=>({state:s,result:{score:s.game.score,correct:s.game.lines}});
const blocks:RankedEngine<BlockRun>={
  metric:'points',
  start(c){return {game:blockStart(draw(c,'ranked-blocks',0)),nextTick:c.now+delayBlock(0),placed:0,lastInput:c.now-INPUT_MS};},
  view(s,c):RankBoard{
    const {game}=s, falling=new Set(game.piece.shape.map(([x,y])=>(game.piece.y+y)*blockWidth+game.piece.x+x));
    const cells=Array.from({length:blockHeight*blockWidth},(_,i):RankCell=>{
      const locked=game.board[Math.floor(i/blockWidth)][i%blockWidth];
      if(falling.has(i))return {label:'▪',tone:'active',aria:t(c,'Falling block','Bloque que cae')};
      if(locked)return {label:'',tone:lockedTones[locked],aria:t(c,'Placed block','Bloque colocado')};
      return {label:'',tone:'muted'};
    });
    const buttons=[
      {label:'←',aria:t(c,'Left','Izquierda'),value:'left',keys:['ArrowLeft']},
      {label:'→',aria:t(c,'Right','Derecha'),value:'right',keys:['ArrowRight']},
      {label:'↻',aria:t(c,'Rotate','Girar'),value:'rotate',keys:['ArrowUp']},
      {label:'↓',aria:t(c,'Down','Abajo'),value:'down',keys:['ArrowDown']},
      {label:t(c,'Drop','Soltar'),value:'drop',keys:[' ']},
      {label:t(c,'End run','Terminar partida'),value:'end',disabled:s.placed===0},
    ];
    return {prompt:t(c,'Clear the rows','Despeja las filas'),
      detail:t(c,`${game.score} points · ${game.lines} rows`,`${game.score} puntos · ${game.lines} filas`),grid:{columns:blockWidth,cells},buttons,
      auto:{value:'tick',delayMs:Math.max(10,s.nextTick-c.now)}};
  },
  step(state,value,c){
    if(state.game.ended||c.now<c.started||
      (!blockInputs.includes(value as BlockMove)&&value!=='tick'&&value!=='end'))return null;
    const s=advanceBlocks(state,c);
    if(s.game.ended)return finishBlock(s);
    if(value==='tick')return {state:s};
    if(value==='end')return s.placed>0?finishBlock(s):null;
    if(c.now-s.lastInput<INPUT_MS)return {state:s};
    const next={...applyBlock(s,value as BlockMove,c),lastInput:c.now};
    if(next.placed>s.placed)next.nextTick=c.now+delayBlock(next.game.lines);
    return next.game.ended?finishBlock(next):{state:next};
  },
};

export const arcadeBoardEngines={snake,'falling-blocks':blocks};
