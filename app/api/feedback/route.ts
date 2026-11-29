import { createHmac } from 'node:crypto';
import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { gameById } from '@/lib/catalog';
import { currentUser, privilegedClient } from '@/lib/server/supabase';
import { apiResult, readBody } from '@/lib/server/http';

const report=z.object({ game:z.string().refine((value)=>Boolean(gameById(value))).optional(), body:z.string().trim().min(10).max(1200) }).strict();

export async function POST(request:NextRequest){
  const data=await readBody(request,report,5200);
  if(!data)return apiResult({error:'invalid'},400);
  const db=privilegedClient();
  if(!db)return apiResult({error:'unavailable'},503);
  const identity=await currentUser();
  const forwarded=process.env.VERCEL==='1'?request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim():undefined;
  const visitor=identity?.user.id??forwarded??'guest';
  const fingerprint=createHmac('sha256',process.env.COMPETITION_SECRET!).update(visitor.slice(0,100)).digest('hex');
  const {data:sent,error}=await db.rpc('submit_feedback',{p_owner:identity?.user.id??null,p_fingerprint:fingerprint,p_game:data.game??null,p_body:data.body});
  if(error)return apiResult({error:'unavailable'},503);
  return sent?apiResult({ok:true},201):apiResult({error:'wait'},429);
}
