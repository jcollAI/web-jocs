import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { games } from '../../lib/catalog';

const first='11111111-1111-4111-8111-111111111111';
const second='22222222-2222-4222-8222-222222222222';

test('normal game activity is automatic, per-game, anonymous and does not store unverified scores',async t=>{
  const pg=await PGlite.create();
  t.after(()=>pg.close());
  await pg.exec('create schema neon_auth; create table neon_auth."user" (id uuid primary key);');
  for(const name of ['0001_arcade','0002_player_progress','0003_quiz_rankings','0004_automatic_ranking_aliases','0005_game_activity','0007_game_activity_entry_time']){
    await pg.exec(await readFile(new URL('../../db/migrations/'+name+'.sql',import.meta.url),'utf8'));
  }
  await pg.query('insert into neon_auth."user"(id) values ($1),($2)',[first,second]);

  async function start(user:string,game:string){
    const res=await pg.query<{token:string}>('select public.start_game_activity($1,$2) as token',[user,game]);
    return res.rows[0].token;
  }
  async function finish(user:string,game:string,token:string){
    const res=await pg.query<{ok:boolean}>('select public.finish_game_activity($1,$2,$3) as ok',[user,game,token]);
    return res.rows[0].ok;
  }
  async function get(game:string){
    const res=await pg.query<{listing:{total:number;rows:{alias:string;played_count:number;duration_ms:number}[]}}>(
      'select public.get_game_activity($1,1) as listing',[game]);
    return res.rows[0].listing;
  }

  for(const game of games){
    const token=await start(first,game.id);
    await pg.query("update game_activity_active set started_at=clock_timestamp()-interval '10 seconds' where token=$1",[token]);
    assert.equal(await finish(second,game.id,token),false,'another player cannot finish a game');
    assert.equal(await finish(first,game.id,token),true,'catalog game tracks real server elapsed time: '+game.id);
    assert.equal(await finish(first,game.id,token),false,'replay must not count twice');
    const listing=await get(game.id);
    assert.equal(listing.total,1);
    const row=listing.rows[0];
    assert.match(row.alias,/^Player-[a-f0-9]+$/);
    assert.equal(row.played_count,1);
    assert.ok(row.duration_ms>=10000);
    assert.deepEqual(Object.keys(row).sort(),['alias','duration_ms','place','played_count']);
  }

  const race=await pg.query<{token:string}>(
    "select public.start_game_activity($1,$2,clock_timestamp()-interval '2 seconds') as token",[second,'flag-master']);
  assert.equal(await finish(second,'flag-master',race.rows[0].token),true,'auth latency cannot erase a fast finish');
  const expired=await start(second,'snake');
  await pg.query("update game_activity_active set started_at=clock_timestamp()-interval '3 hours' where token=$1",[expired]);
  assert.equal(await finish(second,'snake',expired),false,'expired attempts do not rank');
  assert.equal((await get('snake')).total,1);
  assert.equal((await get('not-a-game')).total,0);
  await pg.query('delete from neon_auth."user" where id=$1',[first]);
  assert.equal((await get('snake')).total,0,'account erasure removes public participation');
});
