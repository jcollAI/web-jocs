import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { GAME_LEADERBOARD_LIMIT, gameRankingMode } from '../../lib/games/leaderboard';

test('game pages offer rankings only for verified modes',()=>{
  assert.equal(gameRankingMode('capital-challenge'),'world');
  assert.equal(gameRankingMode('football-journey'),'football');
  assert.equal(gameRankingMode('number-sequence'),'quiz');
  assert.equal(gameRankingMode('world-cup-vault'),'quiz');
  assert.equal(gameRankingMode('flag-master'),'quiz');
  assert.equal(gameRankingMode('country-shape'),'quiz');
  assert.equal(gameRankingMode('population-battle'),'quiz');
  assert.equal(gameRankingMode('snake'),undefined);
  assert.equal(gameRankingMode('unknown'),undefined);
});

test('Postgres ranks opted-in users on verified totals per game, accepts one answer per round, and paginates public listings',async(t)=>{
  const pg=await PGlite.create();
  t.after(()=>pg.close());
  await pg.exec(`
    create schema neon_auth;
    create table neon_auth."user" (id uuid primary key);
    create table public.profiles (id uuid primary key default gen_random_uuid(), username text, ranking_visible boolean);
    create table public.ranked_runs (user_id uuid references public.profiles,challenge text,duration_ms integer,
      score integer, completed_at timestamptz);
  `);
  await pg.exec(await readFile(new URL('../../db/migrations/0003_quiz_rankings.sql',import.meta.url),'utf8'));
  const users=(await pg.query<{id:string}>(`insert into public.profiles(username,ranking_visible)
    values ('PublicPlayer',true),('PrivatePlayer',false) returning id`)).rows;
  const [publicPlayer,privatePlayer]=users.map((user)=>user.id);
  await pg.query('insert into neon_auth."user" values ($1),($2)',[publicPlayer,privatePlayer]);
  const five=Array.from({length:5},()=>({correct:1,choices:[{en:'wrong',es:'mal'},{en:'right',es:'bien'}],
    explanation:{en:'answer explained',es:'respuesta explicada'}}));
  const game='number-sequence', second='world-cup-vault';
  const create=async(user:string,id:string)=>(await pg.query<{id:string}>(`insert into public.quiz_ranked_runs
    (user_id,game_id,utc_day,questions,started_at,round_started_at)
    values ($1,$2,(clock_timestamp() at time zone 'UTC')::date,$3,clock_timestamp()-interval '10 seconds',clock_timestamp()-interval '1 second')
    returning id`,[user,id,JSON.stringify(five)])).rows[0].id;
  const run=await create(publicPlayer,game), other=await create(publicPlayer,second), privateRun=await create(privatePlayer,game);
  const answer=async(user:string,id:string,runId:string,round:number,choice:number)=>(await pg.query<{result:{error?:string;correct?:boolean}}>(
    `select public.answer_game_quiz($1,$2,$3,$4,$5) as result`,[user,id,runId,round,choice])).rows[0].result;
  const grade=async(user:string,id:string,runId:string,round:number,choice:number)=>{
    await pg.query(`update public.quiz_ranked_runs set round_started_at=clock_timestamp()-interval '1 second' where id=$1`,[runId]);
    return answer(user,id,runId,round,choice);
  };
  assert.deepEqual(await answer(privatePlayer,game,run,0,1),{error:'missing'});
  assert.deepEqual(await answer(publicPlayer,second,run,0,1),{error:'missing'});
  assert.deepEqual(await answer(publicPlayer,game,run,0,2),{error:'invalid'});
  assert.deepEqual(await answer(publicPlayer,game,run,3,1),{error:'stale'});
  const initial=await grade(publicPlayer,game,run,0,1);
  assert.equal(initial.correct,true);
  assert.deepEqual(await answer(publicPlayer,game,run,0,1),{error:'stale'});
  assert.deepEqual(await answer(publicPlayer,game,run,1,1),{error:'fast'});
  for(let round=1;round<5;round++)assert.equal((await grade(publicPlayer,game,run,round,0)).correct,false);
  for(let round=0;round<5;round++)assert.equal((await grade(privatePlayer,game,privateRun,round,1)).correct,true);
  for(let round=0;round<5;round++)assert.equal((await grade(publicPlayer,second,other,round,1)).correct,true);
  await pg.query(`insert into public.ranked_runs values ($1,'world',10000,300,now()), ($1,'world',20000,500,now()),
    ($1,'world',null,500,null), ($2,'world',10000,500,now())`,[publicPlayer,privatePlayer]);
  type Row={place:number;username:string;games_played:number;duration_ms:number;correct_answers:number;best_score:number};
  const page=async(id:string,legacy:string|null=null,pageNumber=1)=>(await pg.query<{listing:{total:number;page:number;rows:Row[]}}>(
    `select public.get_game_leaderboard($1,$2,$3) as listing`,[id,legacy,pageNumber])).rows[0].listing;
  const list=async(id:string,legacy:string|null=null)=>(await page(id,legacy)).rows;
  const [row]=await list(game);
  assert.ok(Number(row.duration_ms)>=10_000&&Number(row.duration_ms)<=840_000);
  assert.deepEqual({...row,duration_ms:0},
    {place:1,username:'PublicPlayer',games_played:1,duration_ms:0,correct_answers:1,best_score:100});
  assert.equal((await list(game)).length,1);
  assert.equal((await list(second))[0].correct_answers,5);
  assert.deepEqual(await list('capital-challenge','world'),
    [{place:1,username:'PublicPlayer',games_played:2,duration_ms:30000,correct_answers:8,best_score:500}]);
  await pg.query('update public.profiles set ranking_visible=false where id=$1',[publicPlayer]);
  assert.deepEqual(await list(game),[]);
  assert.deepEqual(await list(second),[]);
  await pg.exec(`insert into public.profiles(username,ranking_visible)
    select 'VisiblePlayer-'||index,true from generate_series(1,51) as index;
    insert into public.ranked_runs select id,'football',13000,100,now() from public.profiles where ranking_visible=true;`);
  assert.equal((await list('football-journey','football')).length,GAME_LEADERBOARD_LIMIT);
  const next=await page('football-journey','football',2);
  assert.equal(next.page,2);
  assert.equal(next.total,51);
  assert.equal(next.rows.length,1);
  assert.equal(next.rows[0].place,51);
  assert.deepEqual(await page('football-journey','football',123),next);
  await pg.exec('create role visitor; set role visitor;');
  await assert.rejects(pg.query('select * from public.get_game_leaderboard($1,$2,1)',[game,null]),/permission denied/);
  await assert.rejects(pg.query('select questions from public.quiz_ranked_runs'),/permission denied/);
});
