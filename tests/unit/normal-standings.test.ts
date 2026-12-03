import { test } from 'node:test';
import { readFile,readdir } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { normalStandingsSql } from '../../lib/games/normal-standings';

test('normal board has the same top 50 for every viewer and never exposes private identity',async(t)=>{
  const pg=await PGlite.create(); t.after(()=>pg.close());
  await pg.exec(`
   create schema neon_auth;
   create table neon_auth."user"(id uuid primary key default gen_random_uuid(), n integer);
   insert into neon_auth."user"(n) select generate_series(1,63);
  `);
  const url=new URL('../../db/migrations/',import.meta.url);
  for(const name of (await readdir(url)).filter(n=>n.endsWith('.sql')).sort())await pg.exec(await readFile(new URL(name,url),'utf8'));
  await pg.exec(`
    insert into public.player_public_nicknames(user_id,nickname) select id,'World_Pilot' from neon_auth."user" where n=62;
    insert into public.unified_game_runs(user_id,game_id,locale,seed,completed_at,score,correct,duration_ms)
      select id,'snake',case when n%2=0 then 'es' else 'en' end,4294967295,clock_timestamp()+interval '1 second',6300-n*100,63-n,3000
      from neon_auth."user" where n<=62;
    insert into public.unified_game_runs(user_id,game_id,locale,seed) select id,'snake','en',100 from neon_auth."user" where n=63;
  `);
  const [outside,unfinished]=(await pg.query<{id:string}>(`select id from neon_auth."user" where n in (62,63) order by n`)).rows;
  type Result={viewer:{alias:string;place:number|null}|null;rankings:Record<string,unknown>[]};
  const get=async(id:string|null)=>(await pg.query<Result>(normalStandingsSql,['snake',id])).rows[0];
  const guest=await get(null), personal=await get(outside.id);
  assert.equal(guest.viewer,null);
  assert.equal(guest.rankings.length,50);
  assert.deepEqual(personal.rankings,guest.rankings);
  assert.deepEqual(personal.viewer,{alias:'World_Pilot',place:62});
  assert.equal((await get(unfinished.id)).viewer?.place,null);
  assert.ok(!JSON.stringify(personal).includes(outside.id));
  await pg.exec("set role kivorra_player");
  await assert.rejects(pg.query("select * from public.unified_game_runs"),/permission denied/);
});
