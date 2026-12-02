import { randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiResult,readBody } from '@/lib/server/http';
import { currentUser } from '@/lib/server/auth';
import { db } from '@/lib/server/db';
import { rankedChallenges } from '@/lib/server/ranked';

const code=z.string().trim().toUpperCase().regex(/^[A-F0-9]{16}$/);
const input=z.discriminatedUnion('action',[
  z.object({action:z.literal('create'),challenge:z.enum(rankedChallenges)}).strict(),
  z.object({action:z.literal('join'),code}).strict(),
  z.object({action:z.literal('view'),code}).strict(),
]);

export async function POST(request:NextRequest){
  const data=await readBody(request,input);
  if(!data)return apiResult({error:'invalid'},400);
  const sql=db();
  if(!sql)return apiResult({error:'unavailable'},503);
  const identity=await currentUser();
  if(!identity)return apiResult({error:'signin'},401);
  const user=identity.id;
  const invite=data.action==='create'?randomBytes(8).toString('hex').toUpperCase():data.code;
  try{
    if(data.action==='create'){
      const [row]=await sql`select public.create_duel(${user},${invite},${data.challenge}) as created`;
      if(!row?.created)return apiResult({error:'limit'},429);
    }else if(data.action==='join'){
      const [row]=await sql`select public.join_duel(${user},${invite}) as joined`;
      if(!row?.joined)return apiResult({error:'missing'},404);
    }
    const [room]=await sql`select * from public.view_duel(${user},${invite})`;
    return room?apiResult({room}):apiResult({error:'missing'},404);
  }catch{return apiResult({error:'unavailable'},503);}
}
