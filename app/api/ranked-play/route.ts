import { createHmac } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { currentUser,sessionIdentity } from '@/lib/server/auth';
import { gameStandingsSql } from '@/lib/games/standings-sql';
import type { PersonalStanding } from '@/lib/games/leaderboard';
import { db } from '@/lib/server/db';
import { apiResult, readBody } from '@/lib/server/http';
import { rankedPlayEngines } from '@/lib/server/ranked-play';
import { hasRankedPlay, rankedPlayGameIds, type RankContext, type RankResult, type RankedPlayGame, type RankedPlayRow, type RankedPlayView } from '@/lib/games/ranked-play';
import type { Locale } from '@/lib/i18n';
import { utcDate } from '@/lib/games/random';

const lifetime = 20 * 60_000;
const maxMoves = 1600;
const rulesVersion = 1;
const games = z.enum(rankedPlayGameIds);
const locales = z.enum(['en','es']);
const base = { game: games, locale: locales };
const input = z.discriminatedUnion('action', [
  z.object({ ...base, action: z.literal('start') }).strict(),
  z.object({ ...base, action: z.literal('move'), run: z.uuid(), revision: z.number().int().min(0).max(maxMoves),
    value: z.string().trim().min(1).max(160) }).strict(),
]);
const rating = z.object({ score: z.number().int().nonnegative().max(lifetime),
  correct: z.number().int().nonnegative().max(maxMoves).optional(), moves: z.number().int().nonnegative().max(maxMoves).optional() }).strict();
type Stored = { id: string; utc_day: string; revision: number; state: unknown; started_at: string; last_step_at: string;
  completed_at: string | null; duration_ms: number | null; score: number | null; correct: number | null; moves: number | null };

function fairSeed(secret: string, game: string, locale: string, day: string) {
  return createHmac('sha256', secret).update('kivorra/ranked-play/v1/'+game+'/'+locale+'/'+day).digest().readUInt32BE(0);
}
function boardView(row: Stored, game: RankedPlayGame, locale: Locale, spent: number, context: RankContext): RankedPlayView {
  const engine=rankedPlayEngines[game];
  const state=row.completed_at?'complete':spent>=lifetime||row.revision>=maxMoves?'expired':'playing';
  return {run:row.id,revision:row.revision,day:row.utc_day,metric:engine.metric,state,
    ...(state==='playing'?{board:engine.view(row.state,{...context,locale})}:{}),
    ...(state==='complete'?{result:{score:row.score!,...(row.correct!==null?{correct:row.correct}:{}),...(row.moves!==null?{moves:row.moves}:{})}}:{})};
}

export async function GET(request:NextRequest) {
  const game=request.nextUrl.searchParams.get('game')??'';
  const locale=locales.safeParse(request.nextUrl.searchParams.get('locale'));
  const page=z.string().regex(/^[1-9][0-9]{0,6}$/).transform(Number).safeParse(request.nextUrl.searchParams.get('page')??'1');
  if(!hasRankedPlay(game)||!locale.success||!page.success)return apiResult({error:'invalid'},400);
  const sql=db(), metric=rankedPlayEngines[game].metric;
  if(!sql)return apiResult({rankings:[],total:0,page:1,metric,playable:false});
  try {
    const {identity,unavailable:sessionUnavailable}=await sessionIdentity();
    const [value]=await sql.query(gameStandingsSql,[game,metric,page.data,identity?.id??null]);
    const listing=value.listing as {total:number;page:number;rows:Record<string,unknown>[];viewer:PersonalStanding|null};
    const rankings:RankedPlayRow[]=listing.rows.map(r=>({alias:String(r.alias),place:Number(r.place),gamesPlayed:Number(r.games_played),
      durationMs:Number(r.duration_ms),best:Number(r.best),correct:Number(r.correct),bestMoves:r.best_moves===null?null:Number(r.best_moves)}));
    return apiResult({rankings,total:Number(listing.total),page:Number(listing.page),viewer:listing.viewer,sessionUnavailable,metric,playable:Boolean(process.env.COMPETITION_SECRET)});
  } catch {return apiResult({error:'unavailable'},503);}
}

export async function POST(request:NextRequest) {
  const received=Date.now();
  const data=await readBody(request,input);
  if(!data)return apiResult({error:'invalid'},400);
  const sql=db(), secret=process.env.COMPETITION_SECRET;
  if(!sql||!secret)return apiResult({error:'unavailable'},503);
  try {
    const user=await currentUser();
    if(!user)return apiResult({error:'signin'},401);
    const {game,locale}=data, day=utcDate(received);
    const engine=rankedPlayEngines[game], seed=fairSeed(secret,game,locale,day);
    if(data.action==='start'){
      const now=Date.now();
      const initial=engine.start({now,started:now,last:now,locale,seed});
      const stamp=new Date(now).toISOString();
      await sql`insert into public.ranked_play_runs(user_id,game_id,locale,utc_day,metric,rules_version,state,started_at,last_step_at)
        select ${user.id}::uuid,${game},${locale},${day}::date,${engine.metric},${rulesVersion},
          ${JSON.stringify(initial)}::jsonb,${stamp}::timestamptz,${stamp}::timestamptz
        where ${day}::date=(clock_timestamp() at time zone 'UTC')::date
        on conflict (user_id,game_id,locale,utc_day) do nothing`;
    }
    const [stored]=await sql`select id,utc_day::text as utc_day,revision,state,started_at,last_step_at,completed_at,duration_ms,score,correct,moves
      from public.ranked_play_runs where user_id=${user.id}::uuid and game_id=${game} and locale=${locale}
        and utc_day=${day}::date and rules_version=${rulesVersion}
        and (${data.action==='start'?null:data.run}::uuid is null or id=${data.action==='start'?null:data.run}::uuid)`;
    if(!stored)return apiResult({error:'missing'},404);
    const row=stored as Stored, started=new Date(row.started_at).getTime(), last=new Date(row.last_step_at).getTime();
    const now=Math.max(started,received), spent=now-started;
    const context={now,started,last,locale,seed};
    const view=()=>boardView(row,game,locale,spent,context);
    if(data.action==='start'||row.completed_at||spent>=lifetime||row.revision>=maxMoves)return apiResult({view:view()});
    if(row.revision!==data.revision)return apiResult({error:'stale',view:view()},409);
    if(now-last<65)return apiResult({error:'fast',view:view()},429);
    const next=engine.step(row.state,data.value,context);
    if(!next)return apiResult({error:'invalid-move',view:view()},422);
    const completed=Boolean(next.result);
    const proposed=next.result?rating.parse(next.result):null;
    let score=null;
    if(proposed){
      if(engine.metric==='moves'&&proposed.moves===undefined)throw Error('Missing move count');
      score=engine.metric==='time'&&game!=='reaction-test'?spent:proposed.score;
    }
    const result:RankResult|null=proposed?{...proposed,score:score!}:null;
    const stamp=new Date(now).toISOString();
    const [saved]=await sql`with updated as (
      update public.ranked_play_runs set revision=revision+1,state=${completed?null:JSON.stringify(next.state)}::jsonb,
        last_step_at=${stamp}::timestamptz,completed_at=${completed?stamp:null}::timestamptz,
        duration_ms=${completed?spent:null},score=${result?.score??null},correct=${result?.correct??null},moves=${result?.moves??null}
      where id=${row.id}::uuid and user_id=${user.id}::uuid and revision=${row.revision} and completed_at is null
      returning id,user_id,game_id,completed_at,duration_ms
    ), activity as (
      insert into public.game_activity_totals as existing(user_id,game_id,played_count,duration_ms)
      select user_id,game_id,1,duration_ms from updated where completed_at is not null
      on conflict (user_id,game_id) do update set played_count=existing.played_count+1,
        duration_ms=existing.duration_ms+excluded.duration_ms
      returning 1
    ) select updated.id from updated`;
    if(!saved)return apiResult({error:'stale'},409);
    const updated={...row,revision:row.revision+1,state:completed?null:next.state,completed_at:completed?stamp:null,
      score:result?.score??null,correct:result?.correct??null,moves:result?.moves??null};
    return apiResult({view:boardView(updated,game,locale,spent,{...context,last:now})});
  }catch{return apiResult({error:'unavailable'},503);}
}
