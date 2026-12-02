import 'server-only';
import { z } from 'zod';
import { gameById } from '@/lib/catalog';
import type { Result } from '@/lib/progress';

const game=z.string().max(48).refine((id)=>Boolean(gameById(id)));
const unixTime=z.number().int().min(0).refine((time)=>time<=Date.now()+300000);
const day=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value)=>{
  const time=Date.parse(value);
  return Number.isFinite(time)&&new Date(time).toISOString().slice(0,10)===value;
});
export const practiceResultSchema=z.object({
  id:z.uuid(),game,score:z.number().int().min(0).max(1000000),minutesMs:z.number().int().min(0).max(86400000),
  time:unixTime,day:day.optional(),difficulty:z.enum(['easy','standard','hard']),
}).strict().refine((row)=>!row.day||[row.time,row.time-86400000].some((time)=>new Date(time).toISOString().slice(0,10)===row.day));
const account=z.uuid();

export const progressInput=z.discriminatedUnion('action',[
  z.object({account,action:z.literal('favorite'),game,saved:z.boolean()}).strict(),
  z.object({account,action:z.literal('visit'),game,time:unixTime}).strict(),
  z.object({account,action:z.literal('result'),result:practiceResultSchema}).strict(),
]);

export const guestProgressInput=z.object({
  favorites:z.array(game).max(100),
  results:z.array(practiceResultSchema).max(350),
});

export function practiceRow(uid:string,result:Result) {
  return {user_id:uid,result_id:result.id,game:result.game,score:result.score,duration_ms:result.minutesMs,
    played_at:new Date(result.time).toISOString(),daily_date:result.day??null,difficulty:result.difficulty};
}
