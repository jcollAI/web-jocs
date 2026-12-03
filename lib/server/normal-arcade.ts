import { blockStart,moveBlock,snakeStart,snakeStep,type Direction } from '@/lib/games/arcade';
import type { NormalAction,NormalResult } from '@/lib/games/normal-rank';
import { random } from '@/lib/games/random';

const allowedDirections=new Set(['left','right','down','up']);
const allowedBlocks=new Set(['left','right','down','rotate','drop']);

export function verifyNormalArcade(gameId:string,seed:number,actions:readonly NormalAction[]):NormalResult|null{
  const rng=random(seed);
  if(gameId==='snake'){
    let state=snakeStart(), last=0;
    for(const [index,action] of actions.entries()){
      if(action.kind==='finish'&&action.value===undefined&&index===actions.length-1)
        return last>0?{score:state.score,correct:state.score/100}:null;
      if(state.ended||action.kind!=='tick'||typeof action.value!=='string'||!allowedDirections.has(action.value)||action.at-last<160)return null;
      state=snakeStep(state,action.value as Direction,rng);
      last=action.at;
      if(state.ended)return index===actions.length-1?{score:state.score,correct:state.score/100}:null;
    }
  }else if(gameId==='falling-blocks'){
    // The existing UI independently seeds the first piece and subsequent RNG.
    let state=blockStart(random(seed)),last=0;
    for(const [index,action] of actions.entries()){
      if(action.kind==='finish'&&action.value===undefined&&index===actions.length-1)
        return index>0?{score:state.score,correct:state.lines}:null;
      if(state.ended||action.kind!=='block'||typeof action.value!=='string'||!allowedBlocks.has(action.value)
        ||action.at-last<15)return null;
      state=moveBlock(state,action.value as Parameters<typeof moveBlock>[1],rng);
      last=action.at;
      if(state.ended)return index===actions.length-1?{score:state.score,correct:state.lines}:null;
    }
  }
  return null;
}
