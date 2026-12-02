-- Public ranking identity derives from the random managed Auth UUID, never from
-- a player's chosen private username, avatar, email, or an exposed raw UUID.
-- The same versioned alias applies to historic results and users without a profile.
create function public.player_public_alias(p_user uuid)
returns text language sql immutable strict set search_path = '' as $$
  select 'Player-' || substr(encode(sha256(convert_to('kivorra-public-alias:v1:' || p_user::text,'UTF8')),'hex'),1,20);
$$;
revoke all on function public.player_public_alias(uuid) from public;

create or replace function public.get_ranked_leaderboard(p_challenge text,p_from date)
returns table (username text, avatar text, score integer, duration_ms integer, played_on date)
language sql stable set search_path = '' as $$
  select best.username,best.avatar,best.score,best.duration_ms,best.utc_day
  from (
    select distinct on (run.user_id) public.player_public_alias(run.user_id) as username,'bolt'::text as avatar,run.score,run.duration_ms,run.utc_day
    from public.ranked_runs run
    where run.challenge=p_challenge and run.completed_at is not null and run.duration_ms is not null and run.utc_day>=p_from
    order by run.user_id,run.score desc,run.duration_ms asc,run.completed_at asc
  ) best
  order by best.score desc,best.duration_ms asc,lower(best.username) limit 50;
$$;
revoke all on function public.get_ranked_leaderboard(text,date) from public,kivorra_player;

create or replace function public.get_game_leaderboard(p_game text, p_legacy text, p_page integer)
returns jsonb language sql stable set search_path = '' as $$
  with verified as (
    select user_id, ranked.duration_ms, ranked.score/100 as correct
      from public.ranked_runs ranked where p_legacy is not null and ranked.challenge=p_legacy
        and ranked.completed_at is not null and ranked.duration_ms is not null
    union all
    select user_id, quiz.duration_ms, quiz.correct_answers
      from public.quiz_ranked_runs quiz where p_legacy is null and quiz.game_id=p_game and quiz.completed_at is not null
  ), ordered as (
    select row_number() over (order by max(verified.correct) desc,sum(verified.correct) desc,public.player_public_alias(verified.user_id),verified.user_id) as place,
      public.player_public_alias(verified.user_id) as username, count(*)::integer as games_played, sum(verified.duration_ms) as duration_ms,
      sum(verified.correct)::integer as correct_answers, max(verified.correct)*100 as best_score
      from verified
      group by verified.user_id
  ), page_info as (
    select count(*) as total, greatest(1,least(p_page,ceil(count(*)/50.0)::integer)) as page
      from ordered
  )
  select jsonb_build_object('total',total,'page',page,'rows',coalesce((
    select jsonb_agg(to_jsonb(ordered) order by place) from ordered
      where place>(page-1)::bigint*50 and place<=page::bigint*50
  ),'[]'::jsonb)) from page_info;
$$;
revoke execute on function public.get_game_leaderboard(text,text,integer) from public,kivorra_player;
revoke insert (ranking_visible), update (ranking_visible) on public.profiles from kivorra_player;
