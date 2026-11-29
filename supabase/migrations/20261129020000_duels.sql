begin;

create table public.duels (
  code text primary key check (code ~ '^[A-F0-9]{16}$'),
  owner_id uuid not null references auth.users(id) on delete cascade,
  guest_id uuid references auth.users(id) on delete set null,
  challenge text not null check (challenge in ('world','football')),
  utc_day date not null default (now() at time zone 'UTC')::date,
  created_at timestamptz not null default now(),
  check (owner_id<>guest_id)
);
create index duel_owner_day on public.duels (owner_id,utc_day);
create index duel_guest on public.duels (guest_id) where guest_id is not null;
alter table public.duels enable row level security;
revoke all on public.duels from public,anon,authenticated;
grant all on public.duels to service_role;

create function public.create_duel(p_owner uuid,p_code text,p_challenge text) returns boolean
language plpgsql set search_path='' as $$
declare today date := (clock_timestamp() at time zone 'UTC')::date;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_owner::text,209));
  if (select count(*) from public.duels where owner_id=p_owner and utc_day=today)>=5 then return false; end if;
  insert into public.duels(code,owner_id,challenge,utc_day) values(p_code,p_owner,p_challenge,today);
  return true;
end;
$$;

create function public.join_duel(p_player uuid,p_code text) returns boolean
language plpgsql set search_path='' as $$
begin
  if exists(select from public.duels where code=p_code and (owner_id=p_player or guest_id=p_player)) then return true; end if;
  update public.duels set guest_id=p_player where code=p_code and guest_id is null and owner_id<>p_player
    and utc_day=(clock_timestamp() at time zone 'UTC')::date;
  return found;
end;
$$;

create function public.view_duel(p_player uuid,p_code text)
returns table(code text,challenge text,utc_day date,seat text,joined boolean,host_score int,guest_score int,expired boolean)
language sql stable set search_path='' as $$
  select d.code,d.challenge,d.utc_day,case when d.owner_id=p_player then 'host' else 'guest' end,
    d.guest_id is not null,h.score,g.score,d.utc_day<(now() at time zone 'UTC')::date
  from public.duels d
  left join public.ranked_runs h on h.user_id=d.owner_id and h.challenge=d.challenge and h.utc_day=d.utc_day and h.completed_at is not null
  left join public.ranked_runs g on g.user_id=d.guest_id and g.challenge=d.challenge and g.utc_day=d.utc_day and g.completed_at is not null
  where d.code=p_code and (d.owner_id=p_player or d.guest_id=p_player);
$$;
revoke all on function public.create_duel(uuid,text,text),public.join_duel(uuid,text),public.view_duel(uuid,text)
  from public,anon,authenticated;
grant execute on function public.create_duel(uuid,text,text),public.join_duel(uuid,text),public.view_duel(uuid,text) to service_role;

commit;
