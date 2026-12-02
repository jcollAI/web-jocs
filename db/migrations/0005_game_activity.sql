-- Participation is separate from the verified competitive leaderboard.
-- No scores, guesses, personal identifiers or client clocks are published here.
create table public.game_activity_active (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9-]{1,48}$'),
  token uuid not null default gen_random_uuid(),
  started_at timestamptz not null default clock_timestamp(),
  primary key (user_id,game_id)
);
create table public.game_activity_totals (
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9-]{1,48}$'),
  played_count bigint not null check (played_count > 0),
  duration_ms bigint not null check (duration_ms >= 0),
  primary key (user_id,game_id)
);
create index game_activity_listing on public.game_activity_totals (game_id,played_count desc,duration_ms desc,user_id);

create function public.start_game_activity(p_user uuid,p_game text)
returns uuid language sql set search_path = '' as $$
  insert into public.game_activity_active as existing(user_id,game_id)
    values (p_user,p_game)
    on conflict(user_id,game_id) do update set token=excluded.token,started_at=excluded.started_at
    returning existing.token;
$$;

create function public.finish_game_activity(p_user uuid,p_game text,p_token uuid)
returns boolean language sql set search_path = '' as $$
  with now_time as materialized (select clock_timestamp() as stamp),
  completed as (
    delete from public.game_activity_active a using now_time n
    where a.user_id=p_user and a.game_id=p_game and a.token=p_token
      and a.started_at <= n.stamp-interval '250 milliseconds'
      and a.started_at >= n.stamp-interval '2 hours'
    returning floor(extract(epoch from (n.stamp-a.started_at))*1000)::bigint as duration
  ), saved as (
    insert into public.game_activity_totals as existing (user_id,game_id,played_count,duration_ms)
      select p_user,p_game,1,duration from completed
      on conflict (user_id,game_id) do update
        set played_count=existing.played_count+1, duration_ms=existing.duration_ms+excluded.duration_ms
      returning 1
  ) select exists (select 1 from saved);
$$;

create function public.get_game_activity(p_game text,p_page integer)
returns jsonb language sql stable set search_path = '' as $$
  with ordered as (
    select row_number() over (order by played_count desc,duration_ms desc,user_id) as place,
      public.player_public_alias(user_id) as alias,played_count,duration_ms
      from public.game_activity_totals where game_id=p_game
  ), page_info as (
    select count(*) as total,greatest(1,least(p_page,ceil(count(*)/50.0)::integer)) as page from ordered
  )
  select jsonb_build_object('total',total,'page',page,'rows',coalesce((
    select jsonb_agg(to_jsonb(ordered) order by place) from ordered
      where place>(page-1)::bigint*50 and place<=page::bigint*50
  ),'[]'::jsonb)) from page_info;
$$;

alter table public.game_activity_active enable row level security;
alter table public.game_activity_totals enable row level security;
revoke all on table public.game_activity_active,public.game_activity_totals from public;
revoke execute on function public.start_game_activity(uuid,text),
  public.finish_game_activity(uuid,text,uuid),public.get_game_activity(text,integer) from public;
