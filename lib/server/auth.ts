import 'server-only';
import { createNeonAuth } from '@neon/auth/next/server';
import { z } from 'zod';
import { databaseConfigured } from './db';

const actorId=z.uuid();
export const authConfigured=()=>databaseConfigured()&&Boolean(process.env.NEON_AUTH_BASE_URL&&process.env.NEON_AUTH_COOKIE_SECRET);
export const appOrigin=()=>(process.env.AUTH_REDIRECT_ORIGIN??process.env.SITE_URL??
  (process.env.VERCEL_URL?'https://'+process.env.VERCEL_URL:'http://localhost:3000')).replace(/\/$/,'');
let instance:ReturnType<typeof createNeonAuth>|undefined;
export function neonAuth(){
  if(!authConfigured())return null;
  return instance??=createNeonAuth({baseUrl:process.env.NEON_AUTH_BASE_URL!,cookies:{secret:process.env.NEON_AUTH_COOKIE_SECRET!},logLevel:'silent'});
}

export async function sessionIdentity(){
  const auth=neonAuth();
  if(!auth)return {identity:null,unavailable:false};
  try{
    const {data,error}=await auth.getSession({query:{disableCookieCache:true}});
    if(error){
      return {identity:null,unavailable:error.status>=500||error.status===429||error.code?.startsWith('network_')};
    }
    const user=data?.user;
    if(!user?.emailVerified||!actorId.safeParse(user.id).success)return {identity:null,unavailable:false};
    return {identity:{id:user.id,email:user.email,createdAt:new Date(user.createdAt).toISOString()},unavailable:false};
  }catch{return {identity:null,unavailable:true};}
}
export async function currentUser(){
  return (await sessionIdentity()).identity;
}
