import type { NextRequest } from 'next/server';
import { apiResult,readBody } from '@/lib/server/http';
import { sessionIdentity } from '@/lib/server/auth';
import { playerQueries } from '@/lib/server/db';
import { practiceRow,progressInput } from '@/lib/server/progress';
import { gameById } from '@/lib/catalog';
import type { PlayerProgress } from '@/lib/progress';

export async function GET(){
  const {identity:user,unavailable}=await sessionIdentity();
  if(unavailable)return apiResult({error:'unavailable'},503);
  if(!user)return apiResult({error:'signin'},401);
  try{
    const [favorites,results,visits,summary]=await playerQueries(user.id,(sql)=>[
      sql`select game from public.player_favorites where user_id=${user.id} order by game limit 100`,
      sql`select result_id,game,score,duration_ms,played_at::text,daily_date::text,difficulty
        from public.practice_results where user_id=${user.id} order by played_at desc,result_id limit 350`,
      sql`select game from public.player_game_visits where user_id=${user.id} order by visited_at desc,game limit 100`,
      sql`select public.player_practice_summary() as summary`,
    ]);
    const visible=(game:string)=>Boolean(gameById(game));
    const visited=visits.map(({game})=>game as string).filter(visible);
    const progress:PlayerProgress={
      favorites:favorites.map(({game})=>game as string).filter(visible),
      recent:visited.slice(0,10),visited,
      results:results.filter(({game})=>visible(game)).map((row)=>({
        id:row.result_id,game:row.game,score:row.score,minutesMs:row.duration_ms,time:Date.parse(row.played_at),
        day:row.daily_date??undefined,difficulty:row.difficulty,
      })),
      summary:summary[0]?.summary,
    };
    return apiResult({account:user.id,progress});
  }catch{return apiResult({error:'unavailable'},503);}
}

export async function POST(request:NextRequest){
  const payload=await readBody(request,progressInput);
  if(!payload)return apiResult({error:'invalid'},400);
  const {identity:user,unavailable}=await sessionIdentity();
  if(unavailable)return apiResult({error:'unavailable'},503);
  if(!user)return apiResult({error:'signin'},401);
  if(user.id!==payload.account)return apiResult({error:'account-changed'},409);
  try{
    await playerQueries(user.id,(sql)=>{
      if(payload.action==='favorite')return [payload.saved
        ? sql`insert into public.player_favorites(user_id,game) values (${user.id},${payload.game}) on conflict do nothing`
        : sql`delete from public.player_favorites where user_id=${user.id} and game=${payload.game}`];
      if(payload.action==='visit')return [sql`select public.remember_player_visit(${payload.game},${new Date(payload.time).toISOString()}::timestamptz)`];
      const row=practiceRow(user.id,payload.result);
      return [sql`insert into public.practice_results(user_id,result_id,game,score,duration_ms,played_at,daily_date,difficulty)
        values (${user.id},${row.result_id},${row.game},${row.score},${row.duration_ms},${row.played_at},${row.daily_date},${row.difficulty})
        on conflict do nothing`];
    });
    return apiResult({ok:true});
  }catch{return apiResult({error:'unavailable'},503);}
}
