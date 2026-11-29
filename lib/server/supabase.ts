import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { createClient } from '@supabase/supabase-js';
import { cookies } from 'next/headers';

export const authConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const privilegedConfigured = () => Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SECRET_KEY && process.env.COMPETITION_SECRET);
export const appOrigin = () => (process.env.AUTH_REDIRECT_ORIGIN ?? process.env.SITE_URL ??
  (process.env.VERCEL_URL ? 'https://' + process.env.VERCEL_URL : 'http://localhost:3000')).replace(/\/$/,'');

export async function userClient() {
  if(!authConfigured())return null;
  const jar=await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,{
    cookieOptions:{httpOnly:true,sameSite:'lax',secure:appOrigin().startsWith('https:')},
    cookies:{
      getAll:()=>jar.getAll(),
      setAll:(entries)=>{
        try{entries.forEach(({name,value,options})=>jar.set(name,value,options));}
        catch{ /* Session refresh is written by the request proxy for server-rendered pages. */ }
      },
    },
  });
}
export async function currentUser(){
  const client=await userClient();
  if(!client)return null;
  const {data,error}=await client.auth.getUser();
  return !error&&data.user?{client,user:data.user}:null;
}
export function privilegedClient() {
  if(!privilegedConfigured())return null;
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SECRET_KEY!,{
    auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},
  });
}
