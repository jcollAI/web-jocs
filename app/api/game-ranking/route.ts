import { createHmac } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { currentUser,sessionIdentity } from '@/lib/server/auth';
import { quizStandingsSql } from '@/lib/games/standings-sql';
import type { PersonalStanding } from '@/lib/games/leaderboard';
import { db, databaseConfigured } from '@/lib/server/db';
import { apiResult, readBody } from '@/lib/server/http';
import { GAME_RANKED_ROUNDS, gameRankingMode, type GameRankingRow, type GameQuizView } from '@/lib/games/leaderboard';
import { questions, reorder, comparisons, type Question } from '@/lib/games/questions';
import { normalize, random, utcDate } from '@/lib/games/random';
import { gameById } from '@/lib/catalog';
import { bilingual as b } from '@/lib/i18n';
import { isRankedVisual } from '@/lib/server/ranked-visual';
import { verifiedKnowledgeQuestions,type VerifiedKnowledgeQuestion } from '@/lib/server/verified-knowledge';

function rankedQuestions(game: string, rng: () => number): Question[] {
  if (gameById(game)?.engine !== 'compare') return questions(game,rng,GAME_RANKED_ROUNDS);
  const numberEn = new Intl.NumberFormat('en');
  const numberEs = new Intl.NumberFormat('es');
  return comparisons(game,rng,GAME_RANKED_ROUNDS).map(({left,right,unit,a,z,source},i) => ({
    id: 'ranked-comparison-'+i,
    prompt: b(unit.en+': '+left.en+' ('+numberEn.format(a)+'). Is '+right.en+' higher or lower?',
      unit.es+': '+left.es+' ('+numberEs.format(a)+'). ¿'+right.es+' tiene un valor mayor o menor?'),
    choices: [b('Higher','Mayor'),b('Lower','Menor')],
    correct: z>a ? 0 : 1,
    explanation: b(right.en+': '+numberEn.format(z)+'.',right.es+': '+numberEs.format(z)+'.'),
    source,
  }));
}

const gameId=z.string().regex(/^[a-z0-9-]{1,48}$/);
const answer={action:z.literal('answer'),game:gameId,run:z.uuid(),
  round:z.number().int().min(0).max(GAME_RANKED_ROUNDS-1)};
const input=z.union([
  z.object({action:z.literal('start'),game:gameId}).strict(),
  z.object({...answer,choice:z.number().int().min(0).max(3)}).strict(),
  z.object({...answer,guess:z.string().trim().min(1).max(90)}).strict(),
  z.object({...answer,order:z.array(z.number().int().min(0).max(5)).min(2).max(6)}).strict(),
]);

export async function GET(request:NextRequest){
  const game=gameId.safeParse(request.nextUrl.searchParams.get('game'));
  const mode=game.success?gameRankingMode(game.data):undefined;
  const page=z.string().regex(/^[1-9][0-9]{0,6}$/).transform(Number).safeParse(request.nextUrl.searchParams.get('page')??'1');
  if(!game.success||!mode)return apiResult({error:'unsupported'},404);
  if(!page.success)return apiResult({error:'invalid'},400);
  if(!databaseConfigured())return apiResult({error:'unavailable'},503);
  try{
    const {identity,unavailable:sessionUnavailable}=await sessionIdentity();
    const [result]=await db()!.query(quizStandingsSql,[game.data,mode==='quiz'?null:mode,page.data,identity?.id??null]);
    if(!result?.listing)return apiResult({error:'unavailable'},503);
    const listing=result.listing as {total:number;page:number;rows:Record<string,unknown>[];viewer:PersonalStanding|null};
    const rankings:GameRankingRow[]=listing.rows.map((row)=>({place:Number(row.place),username:String(row.username),
      gamesPlayed:Number(row.games_played),durationMs:Number(row.duration_ms),
      correctAnswers:Number(row.correct_answers),bestScore:Number(row.best_score)}));
    return apiResult({rankings,total:Number(listing.total),page:Number(listing.page),viewer:listing.viewer,sessionUnavailable,playable:Boolean(process.env.COMPETITION_SECRET)});
  }catch{return apiResult({error:'unavailable'},503);}
}

export async function POST(request:NextRequest){
  const data=await readBody(request,input);
  if(!data)return apiResult({error:'invalid'},400);
  if(gameRankingMode(data.game)!=='quiz')return apiResult({error:'unsupported'},404);
  const secret=process.env.COMPETITION_SECRET;
  const sql=db();
  if(!sql||!secret)return apiResult({error:'unavailable'},503);
  try{
    const user=await currentUser();
    if(!user)return apiResult({error:'signin'},401);
    const day=utcDate();
    let runId:string;
    let feedback;
    if(data.action==='start'){
      const seed=createHmac('sha256',secret).update('kivorra/game-quiz/v1/'+data.game+'/'+day).digest().readUInt32BE(0);
      const choiceSeed=createHmac('sha256',secret).update('kivorra/game-quiz/choices/v1/'+data.game+'/'+day+'/'+user.id).digest().readUInt32BE(0);
      const choiceRng=random(choiceSeed);
      const pool=verifiedKnowledgeQuestions(data.game,random(seed),choiceRng,GAME_RANKED_ROUNDS)
        ??rankedQuestions(data.game,random(seed)).map((question)=>reorder(question,choiceRng));
      if(pool.length!==GAME_RANKED_ROUNDS)return apiResult({error:'unavailable'},503);
      await sql`insert into public.quiz_ranked_runs(user_id,game_id,utc_day,questions)
        select ${user.id}::uuid,${data.game},${day}::date,${JSON.stringify(pool)}::jsonb
        where ${day}::date=(clock_timestamp() at time zone 'UTC')::date
        on conflict (user_id,game_id,utc_day) do nothing`;
      const [existing]=await sql`select id from public.quiz_ranked_runs
        where user_id=${user.id}::uuid and game_id=${data.game} and utc_day=${day}::date`;
      if(!existing)return apiResult({error:'unavailable'},503);
      runId=existing.id;
    }else{
      runId=data.run;
      const kind='choice' in data?'choice':'guess' in data?'written':'order';
      const submitted='choice' in data?data.choice:'guess' in data?normalize(data.guess):data.order;
      if(typeof submitted==='string'&&!submitted)return apiResult({error:'invalid'},400);
      const [result]=await sql`select public.answer_verified_knowledge(${user.id}::uuid,${data.game},${runId}::uuid,${data.round},${kind},${JSON.stringify(submitted)}::jsonb) as feedback`;
      feedback=result?.feedback;
      if(!feedback)return apiResult({error:'unavailable'},503);
      if(feedback.error==='missing')return apiResult({error:'missing'},404);
      if(feedback.error==='invalid')return apiResult({error:'invalid'},400);
      if(feedback.error==='fast')return apiResult({error:'fast'},429);
      if(feedback.error)feedback=undefined;
    }
    const [run]=await sql`select id,utc_day::text as day,current_round,correct_answers,questions,
      completed_at is not null as done, (utc_day<>(clock_timestamp() at time zone 'UTC')::date
       or clock_timestamp()-started_at>interval '14 minutes') as expired
      from public.quiz_ranked_runs where id=${runId}::uuid and user_id=${user.id}::uuid and game_id=${data.game}`;
    if(!run)return apiResult({error:'missing'},404);
    const state=run.done?'complete':run.expired?'expired':'playing';
    const current=(run.questions as (Question|VerifiedKnowledgeQuestion)[])[run.current_round];
    let question:GameQuizView['question'];
    if(state==='playing'&&current){
      if('input' in current&&current.input==='written')question={input:'written',prompt:current.prompt};
      else if('input' in current&&current.input==='order')question={input:'order',prompt:current.prompt,entries:current.entries};
      else if('choices' in current)question={prompt:current.prompt,choices:current.choices,
        ...(isRankedVisual(current.visual)
          ? { imageUrl: '/api/game-ranking/visual?' + new URLSearchParams({ run:run.id, round:String(run.current_round) }) }
          : {})};
    }
    const view:GameQuizView={id:run.id,day:run.day,round:run.current_round,correctAnswers:run.correct_answers,state, ...(question&&{question})};
    return apiResult({view,feedback});
  }catch{return apiResult({error:'unavailable'},503);}
}
