-- Separate ruleset: scores from the older, different competitive games are not
-- comparable and remain available in account exports and the old tables.
create table public.unified_game_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references neon_auth."user"(id) on delete cascade,
  game_id text not null check (game_id ~ '^[a-z0-9-]{1,48}$'),
  locale text not null check (locale in ('en','es')),
  seed bigint not null check (seed between 0 and 4294967295),
  rules_version smallint not null default 1,
  started_at timestamptz not null default clock_timestamp(),
  state jsonb check (state is null or octet_length(state::text)<=2048),
  completed_at timestamptz,
  duration_ms integer check (duration_ms between 0 and 1200000),
  score integer check (score between 0 and 1000000000),
  correct integer check (correct between 0 and 10000),
  check ((completed_at is null and score is null and duration_ms is null)
      or (completed_at >= started_at and score is not null and duration_ms is not null and state is null))
);
alter table public.unified_game_runs enable row level security;
revoke all on table public.unified_game_runs from public,kivorra_player;
create index unified_game_finished on public.unified_game_runs (game_id,rules_version,user_id)
  where completed_at is not null;
create index unified_game_recent on public.unified_game_runs (user_id,started_at desc);
