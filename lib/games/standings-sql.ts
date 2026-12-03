// Both board types calculate the public slice and the viewer's place from the
// same snapshot. The viewer UUID is a server-bound parameter, never JSON.
export const quizStandingsSql = `
with verified as (
  select user_id,duration_ms,score/100 as correct from public.ranked_runs
    where $2::text is not null and challenge=$2 and completed_at is not null and duration_ms is not null
  union all
  select user_id,duration_ms,correct_answers from public.quiz_ranked_runs
    where $2::text is null and game_id=$1 and completed_at is not null
), player_rows as (
  select user_id,public.player_public_alias(user_id) as username,count(*) as games_played,
    sum(duration_ms) as duration_ms,sum(correct) as correct_answers,max(correct)*100 as best_score
  from verified group by user_id
), ordered as (
  select *,row_number() over(order by best_score desc,correct_answers desc,username,user_id) as place
  from player_rows
), page_info as (
  select count(*) as total,greatest(1,least($3::integer,ceil(count(*)/50.0)::integer)) as page from ordered
)
select jsonb_build_object('total',total,'page',page,'rows',coalesce((
  select jsonb_agg(to_jsonb(o)-'user_id' order by place) from ordered o
    where place>(page-1)::bigint*50 and place<=page::bigint*50
),'[]'::jsonb),'viewer',case when $4::uuid is not null then jsonb_build_object(
  'alias',public.player_public_alias($4::uuid),'place',(select place from ordered where user_id=$4::uuid)
) end) as listing from page_info`;

export const gameStandingsSql = `
with player_rows as (
  select user_id,count(*) as games_played,sum(duration_ms) as duration_ms,
    case when $2::text='time' then min(score)
         when $2::text='moves' then min(moves) else max(score) end as best,
    sum(coalesce(correct,0)) as correct,min(moves) as best_moves
  from public.ranked_play_runs
  where game_id=$1 and metric=$2 and rules_version=1 and completed_at is not null
  group by user_id
), ordered as (
  select *,rank() over (order by case when $2 in ('time','moves') then best else -best end) as place,
    row_number() over(order by case when $2 in ('time','moves') then best else -best end,user_id) as row_index,
    public.player_public_alias(user_id) as alias
  from player_rows
), page_info as (
  select count(*) as total,greatest(1,least($3::integer,ceil(count(*)/50.0)::integer)) as page from ordered
)
select jsonb_build_object('total',total,'page',page,'rows',coalesce((
  select jsonb_agg(to_jsonb(o)-'user_id'-'row_index' order by row_index) from ordered o
    where row_index>(page-1)::bigint*50 and row_index<=page::bigint*50
),'[]'::jsonb),'viewer',case when $4::uuid is not null then jsonb_build_object(
  'alias',public.player_public_alias($4::uuid),'place',(select place from ordered where user_id=$4::uuid)
) end) as listing from page_info`;
