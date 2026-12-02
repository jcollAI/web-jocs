begin;

create table public.player_game_visits (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9-]{2,48}$'),
  visited_at timestamptz not null,
  primary key (user_id,game)
);
alter table public.player_game_visits enable row level security;
revoke all on public.player_game_visits from public,anon,authenticated;
grant select,insert,update on public.player_game_visits to authenticated;
grant select on public.player_game_visits to service_role;
create policy visits_read on public.player_game_visits for select to authenticated using ((select auth.uid()) = user_id);
create policy visits_insert on public.player_game_visits for insert to authenticated
  with check ((select auth.uid()) = user_id and visited_at <= now() + interval '5 minutes');
create policy visits_update on public.player_game_visits for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id and visited_at <= now() + interval '5 minutes');

create function public.remember_player_visit(p_game text,p_visited_at timestamptz) returns void
language sql security invoker set search_path = '' as $$
  insert into public.player_game_visits(user_id,game,visited_at)
    values ((select auth.uid()),p_game,p_visited_at)
  on conflict (user_id,game) do update
    set visited_at=greatest(public.player_game_visits.visited_at,excluded.visited_at);
$$;
revoke all on function public.remember_player_visit(text,timestamptz) from public,anon,authenticated;
grant execute on function public.remember_player_visit(text,timestamptz) to authenticated;

-- Full private aggregates are independent of the recent results display limit.
-- SECURITY INVOKER preserves the practice_results table's owner RLS.
create function public.player_practice_summary() returns jsonb
language sql stable security invoker set search_path = '' as $$
  with mine as (
    select game,difficulty,score,duration_ms,daily_date from public.practice_results
    where user_id=(select auth.uid())
  ), by_game as (
    select game,difficulty,max(score) as best,count(*) as runs from mine group by game,difficulty
  ), days as (
    select distinct daily_date from mine where daily_date is not null
  )
  select jsonb_build_object(
    'records',coalesce((select jsonb_agg(to_jsonb(by_game) order by game,difficulty) from by_game),'[]'::jsonb),
    'activeDays',coalesce((select jsonb_agg(daily_date order by daily_date) from days),'[]'::jsonb),
    'minutesMs',coalesce((select sum(duration_ms) from mine),0)
  );
$$;
revoke all on function public.player_practice_summary() from public,anon,authenticated;
grant execute on function public.player_practice_summary() to authenticated;

commit;
