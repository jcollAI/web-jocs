import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { games } from '../../lib/catalog';
import { hasRankedPlay, rankedPlayGameIds } from '../../lib/games/ranked-play';
import { gameRankingMode } from '../../lib/games/leaderboard';

test('the 36 public games each have one verified ranking mode',()=>{
  assert.equal(games.length,36);
  assert.equal(rankedPlayGameIds.length,19);
  assert.equal(new Set(rankedPlayGameIds).size,19);
  for(const game of games)assert.equal(Number(hasRankedPlay(game.id))+Number(Boolean(gameRankingMode(game.id))),1,game.id);
});

test('server listing ignores incomplete games, orders time and score correctly and cannot return private state',async(t)=>{
  const pg=await PGlite.create(); t.after(()=>pg.close());
  await pg.exec(`
    create schema neon_auth;
    create table neon_auth."user"(id uuid primary key default gen_random_uuid());
    create function public.player_public_alias(p_user uuid) returns text language sql immutable as $$
      select 'Player-'||left(md5(p_user::text),20)
    $$;
  `);
  await pg.exec(await readFile(new URL('../../db/migrations/0008_ranked_gameplay.sql',import.meta.url),'utf8'));
  const users=(await pg.query<{id:string}>(`insert into neon_auth."user"(id)
    values (gen_random_uuid()),(gen_random_uuid()),(gen_random_uuid()) returning id`)).rows.map(x=>x.id);
  for(const [game,metric,values] of [['snake','points',[100,400]],['reaction-test','time',[200,900]]] as const){
    for(const [i,score] of values.entries())await pg.query(`insert into public.ranked_play_runs
      (user_id,game_id,locale,utc_day,metric,completed_at,duration_ms,score)
      values ($1,$2,'en',CURRENT_DATE,$3,clock_timestamp(),$4,$5)`,[users[i],game,metric,5000,score]);
    await pg.query(`insert into public.ranked_play_runs (user_id,game_id,locale,utc_day,metric,state)
      values ($1,$2,'en',CURRENT_DATE,$3,'{"privateAnswer":"never public"}'::jsonb)`,[users[2],game,metric]);
    const [{board}]=(await pg.query<{board:{total:number;rows:{best:number}[]}}>(
      'select public.get_ranked_play_leaderboard($1,\'en\',$2,1) as board',[game,metric])).rows;
    assert.equal(board.total,2);
    assert.deepEqual(board.rows.map(r=>r.best),metric==='time'?[200,900]:[400,100]);
    assert.match(JSON.stringify(board),/Player-[a-f0-9]{20}/);
    assert.doesNotMatch(JSON.stringify(board),/privateAnswer|user_id|row_index/);
    const [{empty}]=(await pg.query<{empty:{total:number}}>(
      'select public.get_ranked_play_leaderboard($1,\'es\',$2,1) as empty',[game,metric])).rows;
    assert.equal(empty.total,0);
  }
  await pg.query('delete from neon_auth."user" where id=$1',[users[0]]);
  assert.equal((await pg.query<{count:number}>('select count(*)::int from public.ranked_play_runs where user_id=$1',[users[0]])).rows[0].count,0);
});
