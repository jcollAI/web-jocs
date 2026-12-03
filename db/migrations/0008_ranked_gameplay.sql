-- Ranked game state and inputs are private and server-owned. Only finished aggregate
-- performance under generated aliases is exposed, through the application.
create table public.ranked_play_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9-]{1,48}$'),
  locale text not null check (locale in ('en','es')),
  utc_day date not null,
  metric text not null check (metric in ('points','correct','time','moves')),
  rules_version smallint not null default 1,
  revision integer not null default 0 check (revision between 0 and 1600),
  state jsonb check (state is null or octet_length(state::text) <= 32768),
  started_at timestamptz not null default clock_timestamp(),
  last_step_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  duration_ms integer check (duration_ms between 0 and 1200000),
  score integer check (score between 0 and 1200000),
  correct integer check (correct between 0 and 1600),
  moves integer check (moves between 0 and 1600),
  unique (user_id,game_id,locale,utc_day),
  check (last_step_at >= started_at),
  check ((completed_at is null and score is null and duration_ms is null)
      or (completed_at is not null and completed_at >= started_at and score is not null and duration_ms is not null and state is null)),
  check (completed_at is null or metric <> 'moves' or moves is not null)
);
alter table public.ranked_play_runs enable row level security;
revoke all on table public.ranked_play_runs from public;
create index ranked_play_finished on public.ranked_play_runs(game_id,locale,metric,user_id)
  where completed_at is not null;

create function public.get_ranked_play_leaderboard(p_game text,p_locale text,p_metric text,p_page integer)
returns jsonb language sql stable set search_path = '' as $$
  with player_rows as (
    select user_id, count(*) as games_played, sum(duration_ms)::bigint as duration_ms,
      case when p_metric='time' then min(score)
           when p_metric='moves' then min(moves) else max(score) end as best,
      sum(coalesce(correct,0))::bigint as correct,
      min(moves) as best_moves
    from public.ranked_play_runs
    where game_id=p_game and locale=p_locale and metric=p_metric and rules_version=1 and completed_at is not null
    group by user_id
  ), ordered as (
    select rank() over (order by case when p_metric in ('time','moves') then best else -best end) as place,
      row_number() over (order by case when p_metric in ('time','moves') then best else -best end,user_id) as row_index,
      public.player_public_alias(user_id) as alias,games_played,duration_ms,best,correct,best_moves
    from player_rows
  ), page_info as (
    select count(*) as total,greatest(1,least(p_page,ceil(count(*)/50.0)::integer)) as page from ordered
  ) select jsonb_build_object('total',total,'page',page,'rows',coalesce((
    select jsonb_agg(to_jsonb(ordered)-'row_index' order by row_index) from ordered
    where row_index>(page-1)::bigint*50 and row_index<=page::bigint*50
  ),'[]'::jsonb)) from page_info;
$$;
revoke execute on function public.get_ranked_play_leaderboard(text,text,text,integer) from public;
