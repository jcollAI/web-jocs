import assert from 'node:assert/strict';
import { readFile,readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { gameStandingsSql,quizStandingsSql } from '../../lib/games/standings-sql';

test('a nickname changes every ranking, stays distinct from private profile, and resets to the identical fallback',async(t)=>{
  const pg=await PGlite.create();
  t.after(()=>pg.close());
  const owner='b359103d-2f72-42aa-853d-c863e22f193f';
  const other='38fa428d-44df-4689-b43e-a21952f16422';
  const nickname='Team_42';
  const directory=new URL('../../db/migrations/',import.meta.url);
  await pg.exec(`
    create role visitor;
    create schema neon_auth;
    create table neon_auth."user"(id uuid primary key,email text);
    insert into neon_auth."user" values ('${owner}','private-login@example.invalid'),('${other}','second-login@example.invalid');
  `);
  const files=(await readdir(directory)).filter((file)=>/^000[1-9]_.*\.sql$/.test(file)).sort();
  for(const file of files.slice(0,-1))await pg.exec(await readFile(new URL(file,directory),'utf8'));
  const readAlias=async()=>(await pg.query<{alias:string}>('select public.player_public_alias($1) as alias',[owner])).rows[0].alias;
  const fallback=await readAlias();
  assert.match(fallback,/^Player-[0-9a-f]{20}$/);
  await pg.exec(await readFile(new URL(files.at(-1)!,directory),'utf8'));
  assert.equal(await readAlias(),fallback);
  await pg.exec(`
    insert into public.profiles(id,username,avatar) values ('${owner}','Private_Profile','moon');
    insert into public.ranked_runs(user_id,challenge,utc_day,questions,completed_at,duration_ms,score,current_round)
      values ('${owner}','world',current_date,'[0,0,0,0,0]',now(),1234,500,5);
    insert into public.quiz_ranked_runs(user_id,game_id,utc_day,questions,completed_at,duration_ms,correct_answers,current_round)
      values ('${owner}','flag-master',current_date,'[0,0,0,0,0]',now(),1234,5,5);
    insert into public.ranked_play_runs(user_id,game_id,locale,utc_day,metric,completed_at,duration_ms,score)
      values ('${owner}','reaction-test','en',current_date,'time',clock_timestamp()+interval '1 second',1234,1234);
    insert into public.game_activity_totals(user_id,game_id,played_count,duration_ms)
      values ('${owner}','snake',1,1234);
  `);
  const assertAll=async(alias:string)=>{
    const outputs=await Promise.all([
      pg.query("select * from public.get_ranked_leaderboard('world',current_date)"),
      pg.query("select public.get_game_leaderboard('flag-master',null,1)"),
      pg.query("select public.get_ranked_play_leaderboard('reaction-test','en','time',1)"),
      pg.query("select public.get_game_activity('snake',1)"),
      pg.query(quizStandingsSql,['flag-master',null,1,owner]),
      pg.query(gameStandingsSql,['reaction-test','time',1,owner]),
    ]);
    for(const result of outputs){
      const listing=JSON.stringify(result.rows);
      assert.ok(listing.includes(alias),listing);
      for(const field of [owner,'private-login@example.invalid','Private_Profile','moon'])
        assert.ok(!listing.includes(field),field);
    }
  };
  await assertAll(fallback);
  const scope=async(id:string)=>pg.exec(`reset role; set role kivorra_player; set "kivorra.actor_id" = '${id}'`);
  await scope(owner);
  const upsert='insert into public.player_public_nicknames(user_id,nickname) values ($1,$2) on conflict (user_id) do update set nickname=excluded.nickname';
  for(const bad of ['<script>', 'email@example.com','ab','-nickname','PLAYER-abc','nice name','a'.repeat(25)])
    await assert.rejects(pg.query(upsert,[owner,bad]),/public_nickname_format/);
  await pg.query(upsert,[owner,nickname]);
  await assert.rejects(pg.query('select public.player_public_alias($1)',[owner]),/permission denied/);
  await scope(other);
  assert.deepEqual((await pg.query('select nickname from public.player_public_nicknames')).rows,[]);
  await assert.rejects(pg.query(upsert,[owner,'Intruder']),/row-level security/);
  await assert.rejects(pg.query(upsert,[other,'team_42']),/public_nickname_unique/);
  assert.equal((await pg.query('delete from public.player_public_nicknames where user_id=$1',[owner])).affectedRows,0);
  await pg.exec('reset role; set role visitor');
  await assert.rejects(pg.query('select nickname from public.player_public_nicknames'),/permission denied/);
  await pg.exec('reset role');
  await assertAll(nickname);
  await scope(owner);
  await pg.query('delete from public.player_public_nicknames where user_id=$1',[owner]);
  await pg.exec('reset role');
  await assertAll(fallback);
  await pg.query(upsert,[owner,nickname]);
  await pg.query('delete from neon_auth."user" where id=$1',[owner]);
  assert.deepEqual((await pg.query('select nickname from public.player_public_nicknames')).rows,[]);
});
