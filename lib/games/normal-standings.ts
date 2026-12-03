// Bound parameters: game ID and authenticated viewer UUID (or null for guests).
export const normalStandingsSql=`with totals as (
       select user_id, max(score) as best,count(*) as games_played,sum(duration_ms) as duration_ms,
          sum(correct) as correct,public.player_public_alias(user_id) as alias
       from public.unified_game_runs where game_id=$1 and rules_version=1 and completed_at is not null
       group by user_id
     ), placed as (
       select *,rank() over(order by best desc,correct desc nulls last) as place,
          row_number() over(order by best desc,correct desc nulls last,alias,user_id) as row_index from totals
     )
     select coalesce((select jsonb_agg(to_jsonb(p)-'user_id'-'row_index' order by row_index) from placed p where row_index<=50),'[]'::jsonb) as rankings,
       case when $2::uuid is not null then jsonb_build_object(
         'alias',public.player_public_alias($2::uuid),
         'place',(select place from placed where user_id=$2::uuid)) else null end as viewer`;
