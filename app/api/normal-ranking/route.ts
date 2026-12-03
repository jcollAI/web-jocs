import { randomInt } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { currentUser,sessionIdentity } from '@/lib/server/auth';
import { db } from '@/lib/server/db';
import { apiResult,readBody } from '@/lib/server/http';
import { maxNormalActions,maxNormalDuration,normalRankable,type NormalAction } from '@/lib/games/normal-rank';
import { normalStandingsSql } from '@/lib/games/normal-standings';
import type { Locale } from '@/lib/i18n';
import { verifyNormalArcade } from '@/lib/server/normal-arcade';
import { verifyNormalWords } from '@/lib/server/normal-words';
import { verifyNormalKnowledge } from '@/lib/server/normal-knowledge';
import { verifyNormalFootball } from '@/lib/server/normal-football';
import { verifyNormalLogic } from '@/lib/server/normal-logic';
import { verifyNormalTimed } from '@/lib/server/normal-timed';
import { reactionUpdate } from '@/lib/server/normal-reaction';

const gameId=z.string().regex(/^[a-z0-9-]{1,48}$/).refine(normalRankable);
const action=z.object({kind:z.string().regex(/^[a-zA-Z0-9-]{1,28}$/),at:z.number().int().min(0).max(maxNormalDuration),
  value:z.union([z.string().max(160),z.number().int().min(-10000000).max(10000000),z.boolean(),
    z.array(z.number().int().min(-10000000).max(10000000)).max(120)]).optional()}).strict();
const requestBody=z.discriminatedUnion('action',[
  z.object({action:z.literal('start'),game:gameId,locale:z.enum(['en','es'])}).strict(),
  z.object({action:z.literal('finish'),game:gameId,run:z.uuid(),trace:z.array(action).min(1).max(maxNormalActions)}).strict(),
  z.object({action:z.literal('reaction-arm'),game:z.literal('reaction-test'),run:z.uuid()}).strict(),
  z.object({action:z.literal('reaction-hit'),game:z.literal('reaction-test'),run:z.uuid()}).strict(),
]);

function replay(game:string,seed:number,locale:Locale,actions:readonly NormalAction[]){
  return verifyNormalArcade(game,seed,actions) ?? verifyNormalWords(game,seed,locale,actions)
    ?? verifyNormalKnowledge(game,seed,locale,actions) ?? verifyNormalFootball(game,seed,locale,actions)
    ?? verifyNormalLogic(game,seed,locale,actions) ?? verifyNormalTimed(game,seed,locale,actions);
}

export async function GET(request:NextRequest){
  const game=gameId.safeParse(request.nextUrl.searchParams.get('game'));
  const sql=db();
  if(!game.success)return apiResult({error:'invalid'},400);
  if(!sql)return apiResult({rankings:[],viewer:null,unavailable:true});
  try{
    const {identity,unavailable:sessionUnavailable}=await sessionIdentity();
    const [row]=await sql.query(normalStandingsSql,[game.data,identity?.id??null]);
    return apiResult({rankings:row.rankings,viewer:row.viewer,sessionUnavailable});
  }catch{return apiResult({error:'unavailable'},503);}
}

export async function POST(request:NextRequest){
  const input=await readBody(request,requestBody,320_000);
  if(!input)return apiResult({error:'invalid'},400);
  const sql=db();
  if(!sql)return apiResult({error:'unavailable'},503);
  try{
    const user=await currentUser();
    if(!user)return apiResult({error:'signin'},401);
    if(input.action==='start'){
      const seed=randomInt(2**32);
      const [row]=await sql`insert into public.unified_game_runs(user_id,game_id,locale,seed)
        select ${user.id}::uuid,${input.game},${input.locale},${seed}
        where (select count(*) from public.unified_game_runs where user_id=${user.id}::uuid
          and started_at>clock_timestamp()-interval '1 minute')<15
        returning id`;
      return row?apiResult({id:row.id,seed}):apiResult({error:'limit'},429);
    }
    const [row]=await sql`select started_at,state,seed,locale,score,correct,completed_at,
       floor(extract(epoch from (clock_timestamp()-started_at))*1000)::integer as elapsed
       from public.unified_game_runs where id=${input.run}::uuid and user_id=${user.id}::uuid
       and game_id=${input.game} and rules_version=1 and started_at>clock_timestamp()-interval '1 day'`;
    if(!row)return apiResult({error:'missing'},404);
    if(row.completed_at)return input.action==='finish'?apiResult({saved:true,score:row.score,correct:row.correct}):apiResult({error:'complete'},409);
    if(row.elapsed>maxNormalDuration)return apiResult({error:'expired'},409);
    if(input.action!=='finish'){
      const step=reactionUpdate(row.state,input.action,Date.now(),randomInt(1300,3901));
      if(!step)return apiResult({error:'stale'},409);
      const {state,median,...feedback}=step;
      const score=median===undefined?null:Math.max(0,1000-median);
      const [updated]=await sql`update public.unified_game_runs
        set state=${score===null?JSON.stringify(state):null}::jsonb,
          completed_at=case when ${score}::integer is not null then clock_timestamp() else null end,
          duration_ms=${score===null?null:row.elapsed},score=${score}
        where id=${input.run}::uuid and user_id=${user.id}::uuid and game_id=${input.game}
          and state is not distinct from ${row.state===null?null:JSON.stringify(row.state)}::jsonb and completed_at is null
        returning id`;
      return updated?apiResult({...feedback,count:state.samples.length,...(score!==null&&{saved:true,score,median})}):
        apiResult({error:'stale'},409);
    }
    if(input.game==='reaction-test'||input.trace.at(-1)!.at>row.elapsed+100||input.trace.some((a,i)=>i>0&&a.at<input.trace[i-1].at))
      return apiResult({error:'invalid'},422);
    const result=replay(input.game,Number(row.seed),row.locale,input.trace);
    if(!result||!Number.isSafeInteger(result.score)||result.score<0||result.score>1_000_000_000
      ||result.correct!==undefined&&(!Number.isSafeInteger(result.correct)||result.correct<0||result.correct>10000)){
      return apiResult({error:'unverified'},422);
    }
    const [saved]=await sql`update public.unified_game_runs
      set completed_at=clock_timestamp(),duration_ms=${row.elapsed},score=${result.score},correct=${result.correct??null},state=null
      where id=${input.run}::uuid and user_id=${user.id}::uuid and game_id=${input.game} and completed_at is null returning id`;
    return saved?apiResult({saved:true,...result}):apiResult({error:'stale'},409);
  }catch{return apiResult({error:'unavailable'},503);}
}
