import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { normalize, utcDate } from '@/lib/games/random';
import { currentUser } from '@/lib/server/auth';
import { db,privilegedConfigured } from '@/lib/server/db';
import { apiResult, readBody } from '@/lib/server/http';
import { rankedChallenges, rankedQuestionSet, type RankedQuestion, type RankedView } from '@/lib/server/ranked';

const input=z.discriminatedUnion('action',[
  z.object({action:z.literal('start'),challenge:z.enum(rankedChallenges)}).strict(),
  z.object({action:z.literal('answer'),run:z.uuid(),round:z.number().int().min(0).max(4),value:z.string().trim().min(1).max(90)}).strict(),
]);

export async function POST(request:NextRequest){
  const data=await readBody(request,input);
  if(!data)return apiResult({error:'invalid'},400);
  const sql=db();
  if(!sql||!privilegedConfigured())return apiResult({error:'unavailable'},503);
  const actor=await currentUser();
  if(!actor)return apiResult({error:'signin'},401);
  try{
    let id: string;
    let feedback: {correct:boolean;explanation:{en:string;es:string}}|undefined;
    if(data.action==='start'){
      const today=utcDate();
      const questions=rankedQuestionSet(data.challenge,today,process.env.COMPETITION_SECRET!);
      const [row]=await sql`select public.start_ranked_run(${actor.id},${data.challenge},${today},${JSON.stringify(questions)}::jsonb) as run`;
      if(typeof row?.run!=='string')return apiResult({error:'unavailable'},503);
      id=row.run;
    }else{
      id=data.run;
      const [row]=await sql`select public.answer_ranked_run(${actor.id},${id},${data.round},${normalize(data.value)}) as answer`;
      const answer=row?.answer;
      if(!answer)return apiResult({error:'unavailable'},503);
      if(answer.error&&answer.error!=='stale'&&answer.error!=='expired')
        return apiResult({error:answer.error},answer.error==='missing'?404:429);
      if(!answer.error)feedback={correct:answer.correct,explanation:answer.explanation};
    }
    const [run]=await sql`select id,challenge,utc_day::text,current_round,questions,score,completed_at,started_at
      from public.ranked_runs where id=${id} and user_id=${actor.id}`;
    if(!run)return apiResult({error:'missing'},404);
    const done=Boolean(run.completed_at);
    const expired=run.utc_day!==utcDate()||Date.now()-new Date(run.started_at).getTime()>14*60000;
    const question=(run.questions as RankedQuestion[])[run.current_round];
    const view:RankedView={id:run.id,challenge:run.challenge,day:run.utc_day,round:run.current_round,score:run.score,
      state:done?'complete':expired?'expired':'playing',
      ...(!done&&!expired&&question?{question:{prompt:question.prompt,choices:question.choices}}:{})};
    return apiResult({view,feedback});
  }catch{return apiResult({error:'unavailable'},503);}
}
