import { randomBytes } from 'node:crypto';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { apiResult,readBody } from '@/lib/server/http';
import { currentUser,privilegedClient } from '@/lib/server/supabase';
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
  const db=privilegedClient();
  if(!db)return apiResult({error:'unavailable'},503);
  const identity=await currentUser();
  if(!identity)return apiResult({error:'signin'},401);
  const user=identity.user.id;
  const invite=data.action==='create'?randomBytes(8).toString('hex').toUpperCase():data.code;
  if(data.action==='create'){
    const {data:created,error}=await db.rpc('create_duel',{p_owner:user,p_code:invite,p_challenge:data.challenge});
    if(error)return apiResult({error:'unavailable'},503);
    if(!created)return apiResult({error:'limit'},429);
  }else if(data.action==='join'){
    const {data:joined,error}=await db.rpc('join_duel',{p_player:user,p_code:invite});
    if(error)return apiResult({error:'unavailable'},503);
    if(!joined)return apiResult({error:'missing'},404);
  }
  const {data:room,error}=await db.rpc('view_duel',{p_player:user,p_code:invite}).maybeSingle();
  if(error)return apiResult({error:'unavailable'},503);
  return room?apiResult({room}):apiResult({error:'missing'},404);
}
