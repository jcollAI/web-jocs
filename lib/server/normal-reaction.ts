import { z } from 'zod';

const scoreState=z.object({samples:z.array(z.number().int().min(1).max(1200000)).max(3),
  signal:z.number().int().positive().nullable(),early:z.boolean()}).strict();
export type ReactionState=z.infer<typeof scoreState>;
const initial:ReactionState={samples:[],signal:null,early:false};
export function reactionUpdate(raw:unknown,action:'reaction-arm'|'reaction-hit',now:number,delay:number){
  const decoded=raw===null?{success:true as const,data:initial}:scoreState.safeParse(raw);
  if(!decoded.success||decoded.data.samples.length>=3)return null;
  const state=decoded.data;
  if(action==='reaction-arm'){
    const signal=now+delay;
    return {state:{...state,signal,early:false},waitMs:delay};
  }
  if(state.signal===null)return null;
  const early=now<state.signal;
  if(early)return {state:{...state,signal:null,early},early:true};
  const ms=Math.max(1,now-state.signal),samples=[...state.samples,ms];
  const median=samples.length===3?[...samples].sort((a,b)=>a-b)[1]:undefined;
  return {state:{samples,signal:null,early},ms,median};
}
