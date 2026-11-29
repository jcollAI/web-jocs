const tailSize = 15;
export const snakeSize = tailSize;
export type Vector = readonly [number,number];
export const directions = {
  up: [0,-1], down: [0,1], left:[-1,0],right:[1,0],
} satisfies Record<string,Vector>;
export type Direction = keyof typeof directions;
export type Snake = { body: Vector[]; direction: Direction; spark: Vector; score: number; ended: boolean };
type Rng = () => number;

function placeSpark(body: Vector[], rng: Rng): Vector {
  const free: Vector[] = [];
  for(let y=0;y<tailSize;y++)for(let x=0;x<tailSize;x++){
    if(!body.some(([a,b])=>a===x&&b===y)) free.push([x,y]);
  }
  return free[Math.floor(rng()*free.length)]??[-1,-1];
}
export function snakeStart(): Snake {
  return {body:[[5,7],[4,7],[3,7]],direction:'right',spark:[8,7],score:0,ended:false};
}
export function snakeStep(state: Snake, move: Direction, rng: Rng): Snake {
  if(state.ended) return state;
  const [a,b]=directions[state.direction];
  const requested=directions[move];
  const direction=a+requested[0]===0&&b+requested[1]===0?state.direction:move;
  const [dx,dy]=directions[direction];
  const [x,y]=[state.body[0][0]+dx,state.body[0][1]+dy];
  const collected=x===state.spark[0]&&y===state.spark[1];
  const body=collected?state.body:state.body.slice(0,-1);
  if(x<0||y<0||x>=tailSize||y>=tailSize||body.some(([a,b])=>a===x&&b===y)) return {...state,ended:true};
  const next: Vector[]=[[x,y],...body];
  return {body:next,direction,score:state.score+(collected?100:0),spark:collected?placeSpark(next,rng):state.spark,ended:next.length===tailSize**2};
}

export const blockWidth=8;
export const blockHeight=13;
export const shapes: Vector[][]=[
  [[0,0],[0,1],[1,1]], [[0,0],[1,0],[2,0]], [[0,0],[0,1],[1,0],[1,1]], [[0,0],[1,0],[1,1],[2,1],[2,2]], [[0,0],[1,0]],
];
export type Piece={x:number;y:number;shape:Vector[];color:number};
export type BlockState={board:number[][];piece:Piece;score:number;lines:number;ended:boolean};
export function newPiece(rng:Rng):Piece{
  const index=Math.floor(rng()*shapes.length);
  return {x:3,y:0,shape:shapes[index],color:index+1};
}
export const blockStart=(rng:Rng):BlockState=>({board:Array.from({length:blockHeight},()=>Array<number>(blockWidth).fill(0)),piece:newPiece(rng),score:0,lines:0,ended:false});
export function fits(board:number[][],piece:Piece){
  return piece.shape.every(([dx,dy])=>{const x=piece.x+dx,y=piece.y+dy;return x>=0&&x<blockWidth&&y>=0&&y<blockHeight&&!board[y][x];});
}
function lockBlock(state:BlockState,rng:Rng):BlockState{
  const board=state.board.map((row)=>[...row]);
  for(const [dx,dy] of state.piece.shape) board[state.piece.y+dy][state.piece.x+dx]=state.piece.color;
  const remaining=board.filter((row)=>row.includes(0));
  const count=blockHeight-remaining.length;
  const next=[...Array.from({length:count},()=>Array<number>(blockWidth).fill(0)),...remaining];
  const piece=newPiece(rng);
  return {board:next,piece,lines:state.lines+count,score:state.score+10+100*count**2,ended:!fits(next,piece)};
}
export function moveBlock(state:BlockState,move:'left'|'right'|'down'|'rotate'|'drop',rng:Rng):BlockState{
  if(state.ended)return state;
  const piece={...state.piece};
  if(move==='left') piece.x--;
  if(move==='right') piece.x++;
  if(move==='down') piece.y++;
  if(move==='rotate'){
    const bottom=Math.max(...piece.shape.map(([,y])=>y));
    piece.shape=piece.shape.map(([x,y])=>[bottom-y,x]);
  }
  if(move==='drop'){
    while(fits(state.board,{...piece,y:piece.y+1}))piece.y++;
    return lockBlock({...state,piece},rng);
  }
  if(fits(state.board,piece))return {...state,piece};
  return move==='down'?lockBlock(state,rng):state;
}
