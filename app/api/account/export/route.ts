import { currentUser,privilegedClient } from '@/lib/server/supabase';

export async function GET() {
  const identity=await currentUser();
  if(!identity)return new Response(null,{status:401});
  const uid=identity.user.id;
  const service=privilegedClient();
  const [profile,favorites,results,visits,ranked,feedback]=await Promise.all([
    identity.client.from('profiles').select('username,avatar,ranking_visible,created_at').eq('id',uid).maybeSingle(),
    identity.client.from('player_favorites').select('game').eq('user_id',uid),
    identity.client.from('practice_results').select('result_id,game,score,duration_ms,played_at,daily_date,difficulty').eq('user_id',uid).limit(1000),
    identity.client.from('player_game_visits').select('game,visited_at').eq('user_id',uid).order('visited_at',{ascending:false}),
    service?.from('ranked_runs').select('challenge,utc_day,score,duration_ms,completed_at').eq('user_id',uid).limit(1000),
    service?.from('feedback_reports').select('game,body,state,created_at').eq('owner',uid).limit(1000),
  ]);
  if([profile,favorites,results,visits,ranked,feedback].some((entry)=>entry?.error))return new Response(null,{status:503});
  return Response.json({email:identity.user.email,joined:identity.user.created_at, profile:profile.data,
    favorites:favorites.data, results:results.data, visits:visits.data, ranked:ranked?.data??[], feedback:feedback?.data??[]},
    {headers:{'Cache-Control':'private, no-store','Content-Disposition':'attachment; filename="kivorra-account.json"'}});
}
