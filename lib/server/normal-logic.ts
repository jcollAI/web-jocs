import type { Locale } from '@/lib/i18n';
import type { NormalAction } from '@/lib/games/normal-rank';
import { adjacentTiles, dropTile, makeSudoku, slidingStart } from '@/lib/games/puzzles';
import { random, shuffled } from '@/lib/games/random';

type NormalLogicResult={score:number;correct?:number};

function index(value:unknown,length:number):value is number {
  return typeof value==='number'&&Number.isInteger(value)&&value>=0&&value<length;
}
function sameBoard(state:readonly number[],target:readonly number[]){
  return state.every((n,i)=>n===target[i]);
}
function finishOnly(action:NormalAction){
  return action.kind==='finish'&&action.value===undefined;
}

function sudoku(seed:number, moves:readonly NormalAction[]):NormalLogicResult|null{
  const {puzzle,solution}=makeSudoku(seed,'standard');
  const entries=[...puzzle];
  for(const action of moves){
    const value=action.value;
    if(action.kind!=='digit'||!Array.isArray(value)||value.length!==2)return null;
    const [cell,digit]=value;
    if(!index(cell,81)||!index(digit,10)||puzzle[cell]||sameBoard(entries,solution))return null;
    entries[cell]=digit;
  }
  return sameBoard(entries,solution)?{score:puzzle.filter(n=>!n).length*20}:null;
}

function merge(seed:number,moves:readonly NormalAction[]):NormalLogicResult|null{
  const rng=random(seed);
  const tiles=Array.from({length:42},()=>rng()<.76?2:4);
  const columns=Array.from({length:5},()=>[] as number[]);
  if(moves.length<1||moves.length>tiles.length)return null;
  let score=0;
  for(const [turn,action] of moves.entries()){
    if(action.kind!=='drop'||!index(action.value,columns.length))return null;
    const column=columns[action.value], tile=tiles[turn];
    if(column.length>=5&&column.at(-1)!==tile)return null;
    const next=dropTile(column,tile);
    columns[action.value]=next.column;
    score+=next.points;
  }
  // The ordinary End run button also allows a player to bank a score before the last tile.
  return {score};
}

function memory(seed:number,actions:readonly NormalAction[]):NormalLogicResult|null{
  const count=6;
  const deck=shuffled(Array.from({length:count*2},(_,i)=>i%count),random(seed));
  const matched=new Set<number>();
  const revealed:number[]=[];
  let moves=0;
  for(const {kind,value} of actions){
    if(matched.size===deck.length)return null;
    if(kind==='hide'){
      if(value!==undefined||revealed.length!==2)return null;
      revealed.length=0;
      continue;
    }
    if(kind!=='flip'||!index(value,deck.length)||revealed.length===2||matched.has(value)||revealed.includes(value))return null;
    revealed.push(value);
    if(revealed.length===2){
      moves++;
      if(deck[revealed[0]]===deck[revealed[1]]){
        revealed.forEach(i=>matched.add(i));
        revealed.length=0;
      }
    }
  }
  return matched.size===deck.length?{score:Math.max(count*20,count*150-moves*15)}:null;
}

function sliding(seed:number,actions:readonly NormalAction[]):NormalLogicResult|null{
  const size=3, blank=size**2-1;
  const cells=slidingStart(size,seed);
  const solved=()=>cells.every((n,i)=>n===i);
  for(const {kind,value} of actions){
    const hole=cells.indexOf(blank);
    if(kind!=='slide'||!index(value,cells.length)||solved()||!adjacentTiles(hole,size).includes(value))return null;
    [cells[value],cells[hole]]=[cells[hole],cells[value]];
  }
  return solved()?{score:Math.max(50,1100-actions.length*10)}:null;
}

/** Replay the exact ordinary Standard rules. A client reports moves, never a score or solution verdict. */
export function verifyNormalLogic(gameId:string,seed:number,_locale:Locale,actions:readonly NormalAction[]):NormalLogicResult|null{
  if(actions.length<2)return null;
  let previous=-1;
  for(const move of actions){
    if(!move||typeof move.kind!=='string'||!Number.isFinite(move.at)||move.at<0||move.at<previous)return null;
    previous=move.at;
  }
  if(!finishOnly(actions[actions.length-1]))return null;
  const moves=actions.slice(0,-1);
  switch(gameId){
    case 'sudoku':return sudoku(seed,moves);
    case 'number-merge':return merge(seed,moves);
    case 'memory-match':return memory(seed,moves);
    case 'puzzle-master':return sliding(seed,moves);
    default:return null;
  }
}
