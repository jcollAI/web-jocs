-- Grade written guesses and event permutations against the private prompt.
-- Keep the existing choice API as a wrapper around the same transactional check.
create function public.answer_verified_knowledge(
  p_user uuid, p_game text, p_run uuid, p_round integer, p_input text, p_answer jsonb
) returns jsonb language plpgsql set search_path = '' as $$
declare
  attempt public.quiz_ranked_runs;
  question jsonb;
  correct boolean;
  correct_answer jsonb;
  received timestamptz;
  choice_index integer;
  entries_count integer;
  provided_count integer;
  distinct_count integer;
  matching_count integer;
begin
  if p_round is null or p_round not between 0 and 4 or p_input is null
    or p_input not in ('choice','written','order') or p_answer is null then
    return jsonb_build_object('error','invalid');
  end if;
  select * into attempt from public.quiz_ranked_runs
    where id=p_run and user_id=p_user and game_id=p_game for update;
  if not found then return jsonb_build_object('error','missing'); end if;
  if attempt.completed_at is not null or attempt.current_round <> p_round then
    return jsonb_build_object('error','stale');
  end if;
  received := clock_timestamp();
  if attempt.utc_day<>(received at time zone 'UTC')::date or received-attempt.started_at>interval '14 minutes' then
    return jsonb_build_object('error','expired');
  end if;
  if received-attempt.round_started_at<interval '350 milliseconds' then
    return jsonb_build_object('error','fast');
  end if;
  question := attempt.questions -> p_round;
  if coalesce(question->>'input','choice') <> p_input then
    return jsonb_build_object('error','invalid');
  end if;
  if p_input='choice' then
    if jsonb_typeof(p_answer)<>'number' or (p_answer #>> '{}') !~ '^[0-3]$' then
      return jsonb_build_object('error','invalid');
    end if;
    choice_index := (p_answer #>> '{}')::integer;
    if choice_index>=jsonb_array_length(question->'choices') then
      return jsonb_build_object('error','invalid');
    end if;
    correct := choice_index=(question->>'correct')::integer;
    correct_answer := question->'choices'->((question->>'correct')::integer);
  elsif p_input='written' then
    if jsonb_typeof(p_answer)<>'string' or character_length(p_answer #>> '{}') not between 1 and 90
      or (p_answer #>> '{}') !~ '^[a-z0-9]+( [a-z0-9]+)*$' then
      return jsonb_build_object('error','invalid');
    end if;
    correct := (question->'accepted') ? (p_answer #>> '{}');
    correct_answer := question->'correctAnswer';
  else
    if jsonb_typeof(p_answer)<>'array' then return jsonb_build_object('error','invalid'); end if;
    entries_count := jsonb_array_length(question->'entries');
    if entries_count not between 2 and 6 or jsonb_array_length(p_answer)<>entries_count then
      return jsonb_build_object('error','invalid');
    end if;
    select count(*), count(distinct value),
      count(*) filter (where value=any(array(select to_jsonb(i) from generate_series(0,entries_count-1) i)))
      into provided_count, distinct_count, matching_count from jsonb_array_elements(p_answer);
    if provided_count<>entries_count or distinct_count<>entries_count or matching_count<>entries_count then
      return jsonb_build_object('error','invalid');
    end if;
    correct := p_answer=question->'correctOrder';
    correct_answer := question->'correctAnswer';
  end if;
  if correct is null or correct_answer is null then return jsonb_build_object('error','invalid'); end if;
  update public.quiz_ranked_runs set current_round=p_round+1, correct_answers=correct_answers+correct::integer,
      round_started_at=received, completed_at=case when p_round=4 then received end,
      duration_ms=case when p_round=4 then floor(extract(epoch from (received-started_at))*1000)::integer end
    where id=p_run;
  return jsonb_build_object('correct',correct,'explanation',question->'explanation','correctAnswer',correct_answer);
end;
$$;

create or replace function public.answer_game_quiz(p_user uuid,p_game text,p_run uuid,p_round integer,p_choice integer)
returns jsonb language sql set search_path = '' as $$
  select public.answer_verified_knowledge(p_user,p_game,p_run,p_round,'choice',to_jsonb(p_choice));
$$;

revoke execute on function public.answer_verified_knowledge(uuid,text,uuid,integer,text,jsonb) from public;
revoke execute on function public.answer_game_quiz(uuid,text,uuid,integer,integer) from public;
