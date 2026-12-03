import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { quizStandingsSql, gameStandingsSql } from '../../lib/games/standings-sql';

type Viewer={alias:string;place:number|null};
type List={total:number;page:number;rows:Record<string,unknown>[];viewer:Viewer|null};

test('a guest gets only public aliases, and a signed-in player knows their true place outside the global top 50',async(t)=>{
  const pg=await PGlite.create();
  t.after(()=>pg.close());
  await pg.exec(`
    create role kivorra_player;
    create schema neon_auth;
    create table neon_auth."user"(id uuid primary key default gen_random_uuid(), n integer);
    create table public.profiles(id uuid primary key,ranking_visible boolean);
    create table public.ranked_runs(user_id uuid,challenge text,duration_ms integer,score integer,completed_at timestamptz,utc_day date);
    create table public.quiz_ranked_runs(user_id uuid,game_id text,duration_ms integer,correct_answers integer,completed_at timestamptz);
    create function public.get_ranked_leaderboard(p_challenge text,p_from date)
    returns table (username text, avatar text, score integer, duration_ms integer, played_on date)
    language sql as $$ select null::text,null::text,null::integer,null::integer,null::date where false $$;
    create function public.get_game_leaderboard(p_game text,p_legacy text,p_page integer)
    returns jsonb language sql as $$ select '{}'::jsonb $$;
    insert into neon_auth."user"(n) select generate_series(1,63);
  `);
  for(const name of ['0004_automatic_ranking_aliases','0008_ranked_gameplay'])
    await pg.exec(await readFile(new URL('../../db/migrations/'+name+'.sql',import.meta.url),'utf8'));
  await pg.exec(`
    insert into public.ranked_runs
      select id,'football',1000,case when n=62 then 0 else 500 end,now(),current_date from neon_auth."user" where n<=62;
    insert into public.ranked_runs select id,'world',1000,100,now(),current_date from neon_auth."user" where n=63;
    insert into public.quiz_ranked_runs
      select id,'number-sequence',1000,case when n=62 then 0 else 5 end,now() from neon_auth."user" where n<=62;
    insert into public.quiz_ranked_runs select id,'number-sequence',null,5,null from neon_auth."user" where n=63;
    insert into public.ranked_play_runs(user_id,game_id,locale,utc_day,metric,completed_at,duration_ms,score)
      select id,'reaction-test',case when n%2=0 then 'es' else 'en' end,current_date,'time',clock_timestamp()+interval '1 second',1000,n*10
      from neon_auth."user" where n<=62;
    insert into public.ranked_play_runs(user_id,game_id,locale,utc_day,metric,completed_at,duration_ms,score)
      select id,'reaction-test','es',current_date-1,'time',clock_timestamp()+interval '1 second',1000,2500
      from neon_auth."user" where n=1;
  `);
  const [outside,unranked]=(await pg.query<{id:string;alias:string}>(`select id,public.player_public_alias(id) alias
    from neon_auth."user" where n in (62,63) order by n`)).rows;
  for(const [sql,game,mode] of [[quizStandingsSql,'football-journey','football'],[quizStandingsSql,'number-sequence',null],
    [gameStandingsSql,'reaction-test','time']] as const){
    const read=async(actor:string|null,page=1)=>(await pg.query<{listing:List}>(sql,[game,mode,page,actor])).rows[0].listing;
    const guest=await read(null);
    const player=await read(outside.id);
    assert.equal(guest.viewer,null);
    assert.equal(guest.total,62);
    assert.equal(guest.rows.length,50);
    assert.deepEqual(player.rows,guest.rows);
    assert.equal(JSON.stringify(player).includes(outside.id),false);
    assert.ok(player.rows.every(row=>!('user_id' in row)&&!('row_index' in row)));
    assert.deepEqual(player.viewer,{alias:outside.alias, place:62});
    assert.deepEqual((await read(unranked.id)).viewer,{alias:unranked.alias,place:null});
    assert.equal((await read(null,2)).rows.length,12);
    if(sql===gameStandingsSql) assert.deepEqual([guest.rows[0].best,guest.rows[0].games_played],[10,2]);
  }
});
