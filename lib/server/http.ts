import 'server-only';
import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { appOrigin } from './supabase';

export const apiResult=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});

export async function readBody<T>(request:NextRequest, schema:z.ZodType<T>,limit=4096){
  const origin=request.headers.get('origin');
  if(!origin||![appOrigin(),request.nextUrl.origin].includes(origin))return null;
  if(!request.headers.get('content-type')?.startsWith('application/json'))return null;
  const stream=request.body?.getReader();
  if(!stream)return null;
  const decoder=new TextDecoder();
  let bytes=0;
  let text='';
  try{
    while(true){
      const {value,done}=await stream.read();
      if(done)break;
      bytes+=value.byteLength;
      if(bytes>limit){void stream.cancel();return null;}
      text+=decoder.decode(value,{stream:true});
    }
    text+=decoder.decode();
    const result=schema.safeParse(JSON.parse(text));
    return result.success?result.data:null;
  }catch{return null;}
}
