-- A published nickname is a separate, explicit field, never copied from the account.
create table public.player_public_nicknames (
  user_id uuid primary key references neon_auth."user"(id) on delete cascade,
  nickname text collate "C" not null,
  constraint public_nickname_format check (
    nickname ~ '^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$' and lower(nickname) not like 'player-%'
  )
);
create unique index public_nickname_unique on public.player_public_nicknames (lower(nickname));
alter table public.player_public_nicknames enable row level security;
revoke all on table public.player_public_nicknames from public,kivorra_player;
grant select,insert,delete on table public.player_public_nicknames to kivorra_player;
grant update(nickname) on table public.player_public_nicknames to kivorra_player;
create policy manage_own_public_nickname on public.player_public_nicknames to kivorra_player
  using ((select public.kivorra_actor_id())=user_id)
  with check ((select public.kivorra_actor_id())=user_id);

-- Keep a single display-name implementation for all standings and preserve
-- the original alias bit for bit when no explicit nickname is set.
create or replace function public.player_public_alias(p_user uuid)
returns text language sql stable strict set search_path = '' as $$
  select coalesce((select nickname from public.player_public_nicknames where user_id=p_user),
    'Player-' || substr(encode(sha256(convert_to('kivorra-public-alias:v1:' || p_user::text,'UTF8')),'hex'),1,20));
$$;
revoke all on function public.player_public_alias(uuid) from public,kivorra_player;
