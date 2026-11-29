import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { normalize, utcDate } from '@/lib/games/random';
import { currentUser, privilegedClient } from '@/lib/server/supabase';
import { apiResult, readBody } from '@/lib/server/http';
import { rankedChallenges, rankedQuestionSet, type RankedQuestion, type RankedView } from '@/lib/server/ranked';

const input=z.discriminatedUnion('action',[
  z.object({action:z.literal('start'),challenge:z.enum(rankedChallenges)}).strict(),
  z.object({action:z.literal('answer'),run:z.uuid(),round:z.number().int().min(0).max(4),value:z.string().trim().min(1).max(90)}).strict(),
]);

export async function POST(request:NextRequest){
  const data=await readBody(request,input);
  if(!data)return apiResult({error:'invalid'},400);
  const db=privilegedClient();
  if(!db)return apiResult({error:'unavailable'},503);
  const actor=await currentUser();
  if(!actor)return apiResult({error:'signin'},401);
  let id: string;
  let feedback: {correct:boolean;explanation:{en:string;es:string}}|undefined;
  if(data.action==='start'){
    const today=utcDate();
    const {data:run,error}=await db.rpc('start_ranked_run',{p_user:actor.user.id,p_challenge:data.challenge,p_day:today,
      p_questions:rankedQuestionSet(data.challenge,today,process.env.COMPETITION_SECRET!)});
    if(error||typeof run!=='string')return apiResult({error:'unavailable'},503);
    id=run;
  }else{
    id=data.run;
    const {data:answer,error}=await db.rpc('answer_ranked_run',{p_user:actor.user.id,p_run:id,p_round:data.round,p_answer:normalize(data.value)});
    if(error||!answer)return apiResult({error:'unavailable'},503);
    if(answer.error&&answer.error!=='stale'&&answer.error!=='expired')
      return apiResult({error:answer.error},answer.error==='missing'?404:429);
    if(!answer.error)feedback={correct:answer.correct,explanation:answer.explanation};
  }
  const {data:run,error}=await db.from('ranked_runs').select('id,challenge,utc_day,current_round,questions,score,completed_at,started_at')
    .eq('id',id).eq('user_id',actor.user.id).maybeSingle();
  if(error||!run)return apiResult({error:'missing'},404);
  const done=Boolean(run.completed_at);
  const expired=run.utc_day!==utcDate()||Date.now()-Date.parse(run.started_at)>14*60000;
  const question=(run.questions as RankedQuestion[])[run.current_round];
  const view:RankedView={id:run.id,challenge:run.challenge,day:run.utc_day,round:run.current_round,score:run.score,
    state:done?'complete':expired?'expired':'playing',
    ...(!done&&!expired&&question?{question:{prompt:question.prompt,choices:question.choices}}:{})};
  return apiResult({view,feedback});
}
