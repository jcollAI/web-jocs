import type { NextRequest } from 'next/server';
import { apiResult,readBody } from '@/lib/server/http';
import { userClient } from '@/lib/server/supabase';
import { practiceRow,progressInput } from '@/lib/server/progress';
import { gameById } from '@/lib/catalog';
import type { PlayerProgress } from '@/lib/progress';

async function progressIdentity(){
  const client=await userClient();
  if(!client)return {failure:apiResult({error:'signin'},401)};
  const {data,error}=await client.auth.getUser();
  if(error?.name==='AuthRetryableFetchError'||error?.status===429||(error?.status??0)>=500){
    return {failure:apiResult({error:'unavailable'},503)};
  }
  if(error||!data.user)return {failure:apiResult({error:'signin'},401)};
  return {client,user:data.user};
}

export async function GET(){
  const identity=await progressIdentity();
  if(identity.failure)return identity.failure;
  const {client,user}=identity;
  const uid=user.id;
  const [favorites,results,visits,summary]=await Promise.all([
    client.from('player_favorites').select('game').eq('user_id',uid).order('game').limit(100),
    client.from('practice_results').select('result_id,game,score,duration_ms,played_at,daily_date,difficulty')
      .eq('user_id',uid).order('played_at',{ascending:false}).order('result_id').limit(350),
    client.from('player_game_visits').select('game').eq('user_id',uid).order('visited_at',{ascending:false}).order('game').limit(100),
    client.rpc('player_practice_summary'),
  ]);
  if(favorites.error||results.error||visits.error||summary.error)return apiResult({error:'unavailable'},503);
  const visited=visits.data.map(({game})=>game).filter((game)=>Boolean(gameById(game)));
  const progress:PlayerProgress={
    favorites:favorites.data.map(({game})=>game).filter((game)=>Boolean(gameById(game))),
    recent:visited.slice(0,10),visited,
    results:results.data.filter(({game})=>Boolean(gameById(game))).map((row)=>({
      id:row.result_id,game:row.game,score:row.score,minutesMs:row.duration_ms,time:Date.parse(row.played_at),
      day:row.daily_date??undefined,difficulty:row.difficulty,
    })),
    summary:summary.data,
  };
  return apiResult({account:uid,progress});
}

export async function POST(request:NextRequest){
  const payload=await readBody(request,progressInput);
  if(!payload)return apiResult({error:'invalid'},400);
  const identity=await progressIdentity();
  if(identity.failure)return identity.failure;
  if(identity.user.id!==payload.account)return apiResult({error:'account-changed'},409);
  const {client,user}=identity;
  const uid=user.id;
  const {error}=payload.action==='favorite'
    ? payload.saved
      ? await client.from('player_favorites').upsert({user_id:uid,game:payload.game},{ignoreDuplicates:true})
      : await client.from('player_favorites').delete().eq('user_id',uid).eq('game',payload.game)
    : payload.action==='visit'
      ? await client.rpc('remember_player_visit',{p_game:payload.game,p_visited_at:new Date(payload.time).toISOString()})
      : await client.from('practice_results').upsert(practiceRow(uid,payload.result),{ignoreDuplicates:true});
  if(error)return apiResult({error:'unavailable'},503);
  return apiResult({ok:true});
}
