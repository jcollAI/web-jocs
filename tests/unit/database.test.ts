import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { utcDate } from '../../lib/games/random';

test('Postgres policies, privileged validation and moderation are enforced together',async()=>{
  const db=new PGlite();
  try{
    const member='00000000-0000-4000-8000-000000000001';
    const outsider='00000000-0000-4000-8000-000000000002';
    await db.exec(`
      create role kivorra_guest;
      create schema neon_auth;
      create table neon_auth."user"(id uuid primary key);
      insert into neon_auth."user" values ('${member}'),('${outsider}');
    `);
    for(const file of ['0001_arcade.sql','0002_player_progress.sql','0003_quiz_rankings.sql','0004_automatic_ranking_aliases.sql']){
      await db.exec(await readFile('db/migrations/'+file,'utf8'));
    }
    await db.exec(`insert into public.profiles(id,username,ranking_visible) values
       ('${member}','arcade_tester',true),('${outsider}','another_tester',false);
       insert into public.admin_members values ('${member}');`);
    const first=await db.query<{id:string}>(`select id from neon_auth."user" where id=$1`,[member]);
    assert.equal(first.rows[0].id,member);
    await db.exec(`set role kivorra_player; set "kivorra.actor_id" = '${outsider}';`);
    assert.equal((await db.query('select * from public.profiles')).rows.length,1);
    assert.equal((await db.query('select * from public.profiles where id=$1',[member])).rows.length,0);
    assert.equal((await db.query("update public.profiles set username='unpermitted' where id=$1 returning id",[member])).rows.length,0);
    await assert.rejects(db.query('update public.profiles set ranking_visible=true'),/permission denied/i);
    await assert.rejects(db.query('select public.player_public_alias($1)',[member]),/permission denied/i);
    await assert.rejects(db.query('select questions from public.ranked_runs'),/permission denied/i);
    await assert.rejects(db.query('select public.moderate_feedback(gen_random_uuid(),\'reviewed\')'),/42501|insufficient_privilege/i);
    const practiceDay=utcDate();
    await db.query("insert into public.practice_results (user_id,result_id,game,score,duration_ms,played_at,daily_date,difficulty) values ($1,gen_random_uuid(),'flag-master',200,50000,now(),$2,'standard')",[outsider,practiceDay]);
    await db.query("select public.remember_player_visit('flag-master',now())");
    await db.query("select public.remember_player_visit('flag-master',now()-interval '1 day')");
    const visit=await db.query<{recent:boolean}>("select visited_at>now()-interval '1 hour' recent from public.player_game_visits");
    assert.deepEqual(visit.rows,[{recent:true}]);
    const summary=await db.query<{summary:unknown}>('select public.player_practice_summary() as summary');
    assert.deepEqual(summary.rows[0].summary,{activeDays:[practiceDay],minutesMs:50000,records:[{game:'flag-master',difficulty:'standard',best:200,runs:1}]});
    await assert.rejects(db.query("insert into public.player_game_visits values ($1,'flag-master',now())",[member]),/row-level security/i);
    await db.exec(`set "kivorra.actor_id" = '${member}';`);
    assert.equal((await db.query('select * from public.player_game_visits')).rows.length,0);
    assert.deepEqual((await db.query<{summary:unknown}>('select public.player_practice_summary() as summary')).rows[0].summary,
      {activeDays:[],minutesMs:0,records:[]});
    await db.exec('reset role; set role kivorra_guest;');
    await assert.rejects(db.query('select public.player_practice_summary()'),/permission denied/i);
    await db.exec('reset role;');
    const questions=JSON.stringify(Array.from({length:5},()=>({prompt:{en:'Question',es:'Pregunta'},valid:['right'],explanation:{en:'Right',es:'Bien'}})));
    const day=utcDate();
    const {rows:[created]}=await db.query<{id:string}>('select public.start_ranked_run($1,\'world\',$2,$3) as id',[member,day,questions]);
    const duplicate=await db.query<{id:string}>('select public.start_ranked_run($1,\'world\',$2,$3) as id',[member,day,questions]);
    assert.equal(duplicate.rows[0].id,created.id);
    const answer=async(actor:string,round:number,guess:string)=>(await db.query<{result:{error?:string;correct?:boolean}}>(
      'select public.answer_ranked_run($1,$2,$3,$4) as result',[actor,created.id,round,guess])).rows[0].result;
    assert.equal((await answer(outsider,0,'right')).error,'missing');
    assert.equal((await answer(member,1,'right')).error,'stale');
    assert.equal((await answer(member,0,'right')).error,'fast');
    for(let round=0;round<5;round++){
      await db.query("update public.ranked_runs set round_started_at=now()-interval '1 second' where id=$1",[created.id]);
      assert.equal((await answer(member,round,round===2?'wrong':'right')).correct,round!==2);
    }
    assert.equal((await answer(member,4,'right')).error,'stale');
    const ranked=await db.query<{username:string;score:number}>('select * from public.get_ranked_leaderboard(\'world\',$1)',[day]);
    assert.deepEqual(ranked.rows.map(({username,score})=>({username,score})),[{username:(await db.query<{alias:string}>('select public.player_public_alias($1) as alias',[member])).rows[0].alias,score:400}]);
    for(let i=0;i<5;i++){
      const saved=await db.query<{ok:boolean}>('select public.submit_feedback($1,\'local-test\',null,\'A report for moderation\') ok',[outsider]);
      assert.equal(saved.rows[0].ok,i<4);
    }
    const reports=await db.query<{id:string}>('select id from public.feedback_reports');
    assert.equal(reports.rows.length,4);
    await db.exec(`reset role; set role kivorra_player; set "kivorra.actor_id" = '${member}';`);
    const moderated=await db.query<{ok:boolean}>('select public.moderate_feedback($1,\'reviewed\') ok',[reports.rows[0].id]);
    assert.equal(moderated.rows[0].ok,true);
    await db.exec('reset role;');
    assert.equal((await db.query('select * from public.admin_audit_logs')).rows.length,1);
    await db.query('delete from neon_auth."user" where id=$1',[outsider]);
    assert.equal((await db.query('select * from public.player_game_visits')).rows.length,0);
    assert.equal((await db.query('select * from public.practice_results')).rows.length,0);
  }finally{await db.close();}
});
