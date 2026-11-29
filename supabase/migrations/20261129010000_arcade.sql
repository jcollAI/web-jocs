begin;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  avatar text not null default 'bolt' check (avatar in ('bolt','planet','spark','moon')),
  ranking_visible boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index profiles_unique_username on public.profiles (lower(username));
alter table public.profiles enable row level security;
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant insert (id,username,avatar,ranking_visible), update (username,avatar,ranking_visible) on public.profiles to authenticated;
create policy profile_read on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy profile_create on public.profiles for insert to authenticated with check ((select auth.uid()) = id);
create policy profile_edit on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create table public.player_favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9-]{2,48}$'),
  primary key (user_id,game)
);
alter table public.player_favorites enable row level security;
revoke all on public.player_favorites from public,anon,authenticated;
grant select, insert, delete on public.player_favorites to authenticated;
create policy favorites_owner on public.player_favorites for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create table public.practice_results (
  user_id uuid not null references auth.users(id) on delete cascade,
  result_id uuid not null,
  game text not null check (game ~ '^[a-z0-9-]{2,48}$'),
  score integer not null check (score between 0 and 1000000),
  duration_ms integer not null check (duration_ms between 0 and 86400000),
  played_at timestamptz not null,
  daily_date date,
  difficulty text not null check (difficulty in ('easy','standard','hard')),
  primary key (user_id,result_id)
);
create index practice_recency on public.practice_results (user_id,played_at desc);
alter table public.practice_results enable row level security;
revoke all on public.practice_results from public,anon,authenticated;
grant select, insert on public.practice_results to authenticated;
create policy practice_read on public.practice_results for select to authenticated using ((select auth.uid()) = user_id);
create policy practice_import on public.practice_results for insert to authenticated with check ((select auth.uid()) = user_id and played_at <= now() + interval '5 minutes');

create table public.admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admin_members enable row level security;
revoke all on public.admin_members from public,anon,authenticated;
grant select on public.admin_members to authenticated;
create policy admin_check_self on public.admin_members for select to authenticated using ((select auth.uid()) = user_id);

create table public.feedback_reports (
  id uuid primary key default gen_random_uuid(),
  owner uuid references auth.users(id) on delete cascade,
  fingerprint text not null,
  game text check (game ~ '^[a-z0-9-]{2,48}$'),
  body text not null check (char_length(body) between 10 and 1200),
  state text not null default 'open' check (state in ('open','reviewed','dismissed')),
  created_at timestamptz not null default now()
);
create index feedback_requests_recent on public.feedback_reports (fingerprint,created_at desc);
create index feedback_open on public.feedback_reports (created_at desc) where state = 'open';
alter table public.feedback_reports enable row level security;
revoke all on public.feedback_reports from public,anon,authenticated;
grant select (id,game,body,state,created_at) on public.feedback_reports to authenticated;
create policy feedback_admin_read on public.feedback_reports for select to authenticated using
  (exists(select 1 from public.admin_members where user_id = (select auth.uid())));

create table public.admin_audit_logs (
  id bigint generated always as identity primary key,
  actor uuid references auth.users(id) on delete set null,
  report_id uuid references public.feedback_reports(id) on delete set null,
  action text not null check (action in ('reviewed','dismissed')),
  created_at timestamptz not null default now()
);
alter table public.admin_audit_logs enable row level security;
revoke all on public.admin_audit_logs from public,anon,authenticated;

create table public.ranked_runs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  challenge text not null check (challenge in ('world','football')),
  utc_day date not null,
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) = 5),
  current_round integer not null default 0 check (current_round between 0 and 5),
  score integer not null default 0 check (score between 0 and 500),
  started_at timestamptz not null default clock_timestamp(),
  round_started_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  duration_ms integer check (duration_ms between 0 and 900000),
  unique(user_id,challenge,utc_day)
);
create index ranked_finish on public.ranked_runs (challenge,utc_day,score desc,duration_ms asc) where completed_at is not null;
alter table public.ranked_runs enable row level security;
revoke all on public.ranked_runs from public,anon,authenticated;
grant all on public.profiles,public.player_favorites,public.practice_results,public.admin_members,public.feedback_reports,
  public.admin_audit_logs,public.ranked_runs to service_role;
grant usage on sequence public.admin_audit_logs_id_seq to service_role;

create function public.submit_feedback(p_owner uuid, p_fingerprint text, p_game text, p_body text) returns boolean
language plpgsql set search_path = '' as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_fingerprint, 105));
  if (select count(*) from public.feedback_reports where fingerprint=p_fingerprint and created_at>now()-interval '1 hour') >= 4 then
    return false;
  end if;
  insert into public.feedback_reports(owner,fingerprint,game,body) values(p_owner,p_fingerprint,p_game,p_body);
  return true;
end;
$$;
revoke all on function public.submit_feedback(uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_feedback(uuid,text,text,text) to service_role;

create function public.moderate_feedback(p_report uuid,p_action text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare changed integer;
begin
  if (select auth.uid()) is null or not exists(select 1 from public.admin_members where user_id=(select auth.uid())) then
    raise insufficient_privilege;
  end if;
  if p_action not in ('reviewed','dismissed') then return false; end if;
  update public.feedback_reports set state=p_action where id=p_report and state='open';
  get diagnostics changed = row_count;
  if changed=1 then
    insert into public.admin_audit_logs(actor,report_id,action) values((select auth.uid()),p_report,p_action);
    return true;
  end if;
  return false;
end;
$$;
revoke all on function public.moderate_feedback(uuid,text) from public,anon,authenticated;
grant execute on function public.moderate_feedback(uuid,text) to authenticated;

create function public.start_ranked_run(p_user uuid,p_challenge text,p_day date,p_questions jsonb) returns uuid
language plpgsql set search_path = '' as $$
declare run uuid;
begin
  if p_day <> (clock_timestamp() at time zone 'UTC')::date then return null; end if;
  insert into public.ranked_runs(user_id,challenge,utc_day,questions) values(p_user,p_challenge,p_day,p_questions)
    on conflict (user_id,challenge,utc_day) do nothing;
  select id into run from public.ranked_runs where user_id=p_user and challenge=p_challenge and utc_day=p_day;
  return run;
end;
$$;
revoke all on function public.start_ranked_run(uuid,text,date,jsonb) from public,anon,authenticated;
grant execute on function public.start_ranked_run(uuid,text,date,jsonb) to service_role;

create function public.answer_ranked_run(p_user uuid,p_run uuid,p_round integer,p_answer text) returns jsonb
language plpgsql set search_path = '' as $$
declare current_run public.ranked_runs;
declare question jsonb;
declare award integer;
declare received timestamptz := clock_timestamp();
begin
  select * into current_run from public.ranked_runs where id=p_run and user_id=p_user for update;
  if not found then return jsonb_build_object('error','missing'); end if;
  if current_run.completed_at is not null or p_round<>current_run.current_round then
    return jsonb_build_object('error','stale');
  end if;
  if received-current_run.started_at>interval '14 minutes' or current_run.utc_day<>(received at time zone 'UTC')::date then
    return jsonb_build_object('error','expired');
  end if;
  if received-current_run.round_started_at<interval '350 milliseconds' then
    return jsonb_build_object('error','fast');
  end if;
  question := current_run.questions -> p_round;
  award := case when (question->'valid') ? p_answer then 100 else 0 end;
  update public.ranked_runs
    set current_round=p_round+1,score=score+award,round_started_at=received,
      completed_at=case when p_round=4 then received end,
      duration_ms=case when p_round=4 then floor(extract(epoch from (received-started_at))*1000)::int end
    where id=p_run;
  return jsonb_build_object('correct',award>0,'explanation',question->'explanation');
end;
$$;
revoke all on function public.answer_ranked_run(uuid,uuid,integer,text) from public,anon,authenticated;
grant execute on function public.answer_ranked_run(uuid,uuid,integer,text) to service_role;

create function public.get_ranked_leaderboard(p_challenge text,p_from date)
returns table (username text, avatar text, score integer, duration_ms integer, played_on date)
language sql stable set search_path = '' as $$
  select best.username,best.avatar,best.score,best.duration_ms,best.utc_day
  from (
    select distinct on (profile.id) profile.username,profile.avatar,run.score,run.duration_ms,run.utc_day
    from public.ranked_runs run join public.profiles profile on profile.id=run.user_id
    where run.challenge=p_challenge and run.completed_at is not null and profile.ranking_visible and run.utc_day>=p_from
    order by profile.id,run.score desc,run.duration_ms asc,run.completed_at asc
  ) best
  order by best.score desc,best.duration_ms asc,lower(best.username) limit 50;
$$;
revoke all on function public.get_ranked_leaderboard(text,date) from public,anon,authenticated;
grant execute on function public.get_ranked_leaderboard(text,date) to service_role;
commit;
