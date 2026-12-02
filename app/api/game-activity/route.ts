import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { gameById } from '@/lib/catalog';
import { currentUser } from '@/lib/server/auth';
import { db } from '@/lib/server/db';
import { apiResult,readBody } from '@/lib/server/http';

const gameId=z.string().regex(/^[a-z0-9-]{1,48}$/);
const pageNumber=z.coerce.number().int().min(1).max(1000000);
const input=z.discriminatedUnion('action',[
  z.object({action:z.literal('start'),game:gameId}).strict(),
  z.object({action:z.literal('finish'),game:gameId,token:z.uuid()}).strict(),
]);

export async function GET(request:NextRequest){
  const game=gameId.safeParse(request.nextUrl.searchParams.get('game'));
  const page=pageNumber.safeParse(request.nextUrl.searchParams.get('page')??'1');
  if(!game.success||!gameById(game.data))return apiResult({error:'missing'},404);
  if(!page.success)return apiResult({error:'invalid'},400);
  const sql=db();
  if(!sql)return apiResult({enabled:false});
  try{
    const [result]=await sql`select public.get_game_activity(${game.data},${page.data}) as listing`;
    const {rows,total,page:effectivePage}=result.listing;
    const rankings=rows.map((row:{alias:string;place:number;played_count:number;duration_ms:number})=>({
      username:String(row.alias),place:Number(row.place),gamesPlayed:Number(row.played_count),durationMs:Number(row.duration_ms),
    }));
    return apiResult({rankings,total:Number(total),page:Number(effectivePage)});
  }catch{return apiResult({error:'unavailable'},503);}
}

export async function POST(request:NextRequest){
  const received=new Date().toISOString();
  const data=await readBody(request,input);
  if(!data)return apiResult({error:'invalid'},400);
  if(!gameById(data.game))return apiResult({error:'missing'},404);
  const sql=db();
  if(!sql)return apiResult({enabled:false});
  try{
    const user=await currentUser();
    if(!user)return data.action==='start'?apiResult({token:null}):apiResult({error:'signin'},401);
    if(data.action==='start'){
      const [row]=await sql`select public.start_game_activity(${user.id}::uuid,${data.game},${received}::timestamptz) as token`;
      return row?.token?apiResult({token:row.token}):apiResult({error:'unavailable'},503);
    }
    const [row]=await sql`select public.finish_game_activity(${user.id}::uuid,${data.game},${data.token}::uuid) as saved`;
    return row?.saved?apiResult({saved:true}):apiResult({error:'not-recorded'},409);
  }catch{return apiResult({error:'unavailable'},503);}
}
