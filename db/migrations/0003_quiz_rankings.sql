-- Only server-graded, completed runs can feed the public per-game leaderboard.
create table public.quiz_ranked_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  game_id text not null,
  utc_day date not null,
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) = 5),
  current_round integer not null default 0 check (current_round between 0 and 5),
  correct_answers integer not null default 0 check (correct_answers between 0 and current_round),
  started_at timestamptz not null default clock_timestamp(),
  round_started_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  duration_ms integer check (duration_ms between 0 and 840000),
  check ((completed_at is not null) = (duration_ms is not null) and (completed_at is not null) = (current_round = 5)),
  unique (user_id, game_id, utc_day)
);

create index quiz_ranked_completed on public.quiz_ranked_runs (game_id, user_id)
  include (correct_answers, duration_ms) where completed_at is not null;

create function public.answer_game_quiz(p_user uuid, p_game text, p_run uuid, p_round integer, p_choice integer)
returns jsonb language plpgsql set search_path = '' as $$
declare
  attempt public.quiz_ranked_runs;
  question jsonb;
  correct boolean;
  received timestamptz;
begin
  if p_round is null or p_choice is null or p_round not between 0 and 4 or p_choice not between 0 and 3 then
    return jsonb_build_object('error', 'invalid');
  end if;
  select * into attempt from public.quiz_ranked_runs
    where id=p_run and user_id=p_user and game_id=p_game for update;
  if not found then return jsonb_build_object('error', 'missing'); end if;
  if attempt.completed_at is not null or attempt.current_round <> p_round then
    return jsonb_build_object('error', 'stale');
  end if;
  received := clock_timestamp();
  if attempt.utc_day<>(received at time zone 'UTC')::date or received-attempt.started_at>interval '14 minutes' then
    return jsonb_build_object('error', 'expired');
  end if;
  if received-attempt.round_started_at<interval '350 milliseconds' then
    return jsonb_build_object('error', 'fast');
  end if;
  question := attempt.questions -> p_round;
  if p_choice >= jsonb_array_length(question->'choices') then
    return jsonb_build_object('error', 'invalid');
  end if;
  correct := p_choice = (question->>'correct')::integer;
  update public.quiz_ranked_runs set current_round=p_round+1, correct_answers=correct_answers+correct::integer,
      round_started_at=received, completed_at=case when p_round=4 then received end,
      duration_ms=case when p_round=4 then floor(extract(epoch from (received-started_at))*1000)::integer end
    where id=p_run;
  return jsonb_build_object('correct', correct, 'explanation', question->'explanation',
    'correctAnswer', question->'choices'->((question->>'correct')::integer));
end;
$$;

-- Legacy rankings keep their existing sources. Practice and duel rooms are not
-- joined here. Legacy score awarded exactly 100 points for each right answer.
create function public.get_game_leaderboard(p_game text, p_legacy text, p_page integer)
returns jsonb language sql stable set search_path = '' as $$
  with verified as (
    select user_id, ranked.duration_ms, ranked.score/100 as correct
      from public.ranked_runs ranked where p_legacy is not null and ranked.challenge=p_legacy
        and ranked.completed_at is not null and ranked.duration_ms is not null
    union all
    select user_id, quiz.duration_ms, quiz.correct_answers
      from public.quiz_ranked_runs quiz where p_legacy is null and quiz.game_id=p_game and quiz.completed_at is not null
  ), ordered as (
    select row_number() over (order by max(verified.correct) desc,sum(verified.correct) desc,lower(profile.username),profile.id) as place,
      profile.username, count(*)::integer as games_played, sum(verified.duration_ms) as duration_ms,
      sum(verified.correct)::integer as correct_answers, max(verified.correct)*100 as best_score
      from verified join public.profiles profile on profile.id=verified.user_id
      where profile.ranking_visible
      group by profile.id, profile.username
  ), page_info as (
    select count(*) as total, greatest(1,least(p_page,ceil(count(*)/50.0)::integer)) as page
      from ordered
  )
  select jsonb_build_object('total',total,'page',page,'rows',coalesce((
    select jsonb_agg(to_jsonb(ordered) order by place) from ordered
      where place>(page-1)::bigint*50 and place<=page::bigint*50
  ),'[]'::jsonb)) from page_info;
$$;

alter table public.quiz_ranked_runs enable row level security;
revoke all on public.quiz_ranked_runs from public;
revoke execute on function public.answer_game_quiz(uuid,text,uuid,integer,integer) from public;
revoke execute on function public.get_game_leaderboard(text,text,integer) from public;
