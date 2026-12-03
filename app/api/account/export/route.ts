import { currentUser } from '@/lib/server/auth';
import { db,playerQueries } from '@/lib/server/db';

export async function GET() {
  const identity=await currentUser();
  if(!identity)return new Response(null,{status:401,headers:{'Cache-Control':'private, no-store'}});
  const sql=db();
  if(!sql)return new Response(null,{status:503,headers:{'Cache-Control':'private, no-store'}});
  const uid=identity.id;
  try{
    const [[profile,favorites,results,visits],ranked,feedback,[tables],[ranking]]=await Promise.all([
      playerQueries(uid,(player)=>[
        player`select username,avatar,created_at from public.profiles where id=${uid}`,
        player`select game from public.player_favorites where user_id=${uid}`,
        player`select result_id,game,score,duration_ms,played_at,daily_date,difficulty from public.practice_results
          where user_id=${uid} order by played_at desc limit 1000`,
        player`select game,visited_at from public.player_game_visits where user_id=${uid} order by visited_at desc`,
      ]),
      sql`select challenge,utc_day,score,duration_ms,completed_at from public.ranked_runs where user_id=${uid} order by started_at desc limit 1000`,
      sql`select game,body,state,created_at from public.feedback_reports where owner=${uid} order by created_at desc limit 1000`,
      sql`select to_regclass('public.quiz_ranked_runs') is not null as quiz, to_regclass('public.game_activity_totals') is not null as activity, to_regclass('public.ranked_play_runs') is not null as play, to_regclass('public.unified_game_runs') is not null as unified`,
      sql`select public.player_public_alias(${uid}::uuid) as alias, (select nickname from public.player_public_nicknames where user_id=${uid}::uuid) as nickname`,
    ]);
    const quizRanked=tables?.quiz?await sql`select game_id,utc_day,correct_answers,completed_at,duration_ms
      from public.quiz_ranked_runs where user_id=${uid} order by completed_at desc nulls last limit 1000`:[];
    const gameActivity=tables?.activity?await sql`select game_id,played_count,duration_ms from public.game_activity_totals where user_id=${uid} order by game_id`:[];
    const rankedPlay=tables?.play?await sql`select game_id,locale,utc_day,metric,score,correct,moves,duration_ms,completed_at
      from public.ranked_play_runs where user_id=${uid} and completed_at is not null order by completed_at desc limit 1000`:[];
    const rankedNormal=tables?.unified?await sql`select game_id,locale,score,correct,duration_ms,completed_at
      from public.unified_game_runs where user_id=${uid} and completed_at is not null order by completed_at desc limit 1000`:[];
    return Response.json({email:identity.email,joined:identity.createdAt,profile:profile[0]??null,rankingAlias:ranking?.alias,publicNickname:ranking?.nickname??null,
      favorites,results,visits,ranked,quizRanked,rankedPlay,rankedNormal,gameActivity,feedback},
      {headers:{'Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="kivorra-account.json"'}});
  }catch{return new Response(null,{status:503,headers:{'Cache-Control':'private, no-store'}});}
}
