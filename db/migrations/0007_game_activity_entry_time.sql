-- Use the time at which the application accepted the start request, not the
-- time after an edge cold start, authentication, and a database connection.
-- The application supplies this timestamp, never a browser request field.
create function public.start_game_activity(p_user uuid,p_game text,p_received timestamptz)
returns uuid language sql set search_path = '' as $$
  insert into public.game_activity_active as existing(user_id,game_id,started_at)
    values (p_user,p_game,greatest(clock_timestamp()-interval '30 seconds',
      least(coalesce(p_received,clock_timestamp()),clock_timestamp())))
    on conflict(user_id,game_id) do update set token=excluded.token,started_at=excluded.started_at
    returning existing.token;
$$;
revoke execute on function public.start_game_activity(uuid,text,timestamptz) from public;
