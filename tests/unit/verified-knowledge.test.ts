import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { random, normalize } from '../../lib/games/random';
import { verifiedKnowledgeQuestions } from '../../lib/server/verified-knowledge';

test('verified written questions accept localized aliases and timeline orders are fair per day',()=>{
  assert.equal(verifiedKnowledgeQuestions('snake',random(9),random(8),5),undefined);
  for(const game of ['guess-the-player','movie-detective']){
    const set=verifiedKnowledgeQuestions(game,random(9),random(8),5)!;
    assert.equal(set.length,5);
    assert.deepEqual(set,verifiedKnowledgeQuestions(game,random(9),random(111),5));
    for(const entry of set){
      assert.equal(entry.input,'written');
      assert.ok(entry.accepted.includes(normalize(entry.correctAnswer.en)));
      assert.ok(entry.accepted.includes(normalize(entry.correctAnswer.es)));
      assert.notEqual(entry.prompt.en,entry.correctAnswer.en);
    }
  }
  const first=verifiedKnowledgeQuestions('timeline',random(9),random(8),5)!;
  const second=verifiedKnowledgeQuestions('timeline',random(9),random(111),5)!;
  assert.equal(new Set(first.map((entry)=>entry.id)).size,5);
  assert.deepEqual(first.map((entry)=>entry.id),second.map((entry)=>entry.id));
  assert.deepEqual(first.map((entry)=>entry.correctAnswer),second.map((entry)=>entry.correctAnswer));
  assert.notDeepEqual(first,second);
  for(const entry of first){
    assert.equal(entry.input,'order');
    assert.equal(entry.entries.length,4);
    assert.notDeepEqual(entry.correctOrder,[0,1,2,3]);
    assert.deepEqual([...entry.correctOrder].sort(),[0,1,2,3]);
    assert.equal(entry.correctOrder.map((position)=>entry.entries[position].es).join(' → '),entry.correctAnswer.es);
    assert.deepEqual(entry.explanation.en.split(' → ').map(Number),entry.explanation.en.split(' → ').map(Number).sort((a,z)=>a-z));
  }
});

test('Postgres grades real typed and ordering challenges, without accepting the wrong input kind',async(t)=>{
  const pg=await PGlite.create();
  t.after(()=>pg.close());
  await pg.exec(`
    create schema neon_auth;
    create table neon_auth."user" (id uuid primary key default gen_random_uuid());
    create table public.profiles (id uuid primary key, username text, ranking_visible boolean);
    create table public.ranked_runs (user_id uuid references public.profiles,challenge text,duration_ms integer,
      score integer, completed_at timestamptz);
  `);
  for(const file of ['0003_quiz_rankings.sql','0006_verified_inputs.sql']){
    await pg.exec(await readFile(new URL('../../db/migrations/'+file,import.meta.url),'utf8'));
  }
  const [actor,other]=(await pg.query<{id:string}>(`insert into neon_auth."user" values(default),(default) returning id`)).rows.map(({id})=>id);
  await pg.query('insert into public.profiles values ($1,$2,true)',[actor,'Player_One']);
  const day=`(clock_timestamp() at time zone 'UTC')::date`;
  const gen=(id:string)=>verifiedKnowledgeQuestions(id,random(44),random(9),5)!;
  const movie=gen('movie-detective'), events=gen('timeline');
  const create=async(game:string,questions:unknown)=>(await pg.query<{id:string}>(`insert into public.quiz_ranked_runs
    (user_id,game_id,utc_day,questions,started_at,round_started_at)
    values ($1,$2,${day},$3,clock_timestamp()-interval '10 seconds',clock_timestamp()-interval '1 second')
    returning id`,[actor,game,JSON.stringify(questions)])).rows[0].id;
  const movieId=await create('movie-detective',movie);
  const eventId=await create('timeline',events);
  const choiceId=await create('number-sequence',Array.from({length:5},()=>({correct:1,
    choices:[{en:'wrong',es:'mal'},{en:'right',es:'bien'}],explanation:{en:'answer explained',es:'respuesta explicada'}})));
  const submit=async(user:string,game:string,run:string,round:number,kind:string,answer:unknown)=>(await pg.query<{feedback:{error?:string;correct?:boolean;correctAnswer?:unknown}}>(
    'select public.answer_verified_knowledge($1,$2,$3,$4,$5,$6) as feedback',[user,game,run,round,kind,JSON.stringify(answer)])).rows[0].feedback;
  const wait=async(run:string)=>pg.query(`update public.quiz_ranked_runs set round_started_at=clock_timestamp()-interval '1 second' where id=$1`,[run]);
  assert.deepEqual(await submit(other,'movie-detective',movieId,0,'written',normalize(movie[0].correctAnswer.es)),{error:'missing'});
  assert.deepEqual(await submit(actor,'movie-detective',movieId,0,'choice',0),{error:'invalid'});
  assert.deepEqual(await submit(actor,'movie-detective',movieId,0,'written','   '),{error:'invalid'});
  assert.deepEqual(await submit(actor,'timeline',eventId,0,'order',[0,0,1,2]),{error:'invalid'});
  assert.deepEqual(await submit(actor,'timeline',eventId,0,'order',[0,1,2,4]),{error:'invalid'});
  assert.deepEqual(await submit(actor,'timeline',eventId,0,'order',['0',1,2,3]),{error:'invalid'});
  assert.deepEqual(await submit(actor,'timeline',eventId,0,'order',[0,1]),{error:'invalid'});
  for(let round=0;round<5;round++){
    await wait(movieId);await wait(eventId);
    const typed=await submit(actor,'movie-detective',movieId,round,'written',normalize(movie[round].correctAnswer.es));
    const prompt=events[round];
    assert.equal(prompt.input,'order');
    const order=await submit(actor,'timeline',eventId,round,'order',round===0?[0,1,2,3]:prompt.correctOrder);
    assert.equal(typed.correct,true);
    assert.deepEqual(typed.correctAnswer,movie[round].correctAnswer);
    assert.equal(order.correct,round!==0);
  }
  assert.deepEqual(await submit(actor,'movie-detective',movieId,4,'written',normalize(movie[4].correctAnswer.es)),{error:'stale'});
  const legacy=await pg.query<{feedback:{correct:boolean}}>('select answer_game_quiz($1,$2,$3,0,1) as feedback',[actor,'number-sequence',choiceId]);
  assert.equal(legacy.rows[0].feedback.correct,true);
  const scores=await pg.query<{game_id:string;correct_answers:number;completed:boolean}>(
    'select game_id,correct_answers,completed_at is not null as completed from quiz_ranked_runs order by game_id');
  assert.deepEqual(scores.rows,[{game_id:'movie-detective',correct_answers:5,completed:true},
    {game_id:'number-sequence',correct_answers:1,completed:false},{game_id:'timeline',correct_answers:4,completed:true}]);
  await pg.exec('create role visitor; set role visitor;');
  await assert.rejects(submit(actor,'movie-detective',movieId,0,'written',normalize(movie[0].correctAnswer.es)),/permission denied/);
});
