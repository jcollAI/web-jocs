import { createHmac } from 'node:crypto';
import { type NextRequest } from 'next/server';
import { z } from 'zod';
import { gameById } from '@/lib/catalog';
import { currentUser } from '@/lib/server/auth';
import { db,privilegedConfigured } from '@/lib/server/db';
import { apiResult, readBody } from '@/lib/server/http';

const report=z.object({ game:z.string().refine((value)=>Boolean(gameById(value))).optional(), body:z.string().trim().min(10).max(1200) }).strict();

export async function POST(request:NextRequest){
  const data=await readBody(request,report,5200);
  if(!data)return apiResult({error:'invalid'},400);
  const sql=db();
  if(!sql||!privilegedConfigured())return apiResult({error:'unavailable'},503);
  const identity=await currentUser();
  const forwarded=process.env.VERCEL==='1'?request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim():undefined;
  const visitor=identity?.id??forwarded??'guest';
  const fingerprint=createHmac('sha256',process.env.COMPETITION_SECRET!).update(visitor.slice(0,100)).digest('hex');
  try{
    const [saved]=await sql`select public.submit_feedback(${identity?.id??null},${fingerprint},${data.game??null},${data.body}) as sent`;
    return saved?.sent?apiResult({ok:true},201):apiResult({error:'wait'},429);
  }catch{return apiResult({error:'unavailable'},503);}
}
