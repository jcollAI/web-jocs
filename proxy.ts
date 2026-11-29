import { createServerClient } from '@supabase/ssr';
import { type NextRequest, NextResponse } from 'next/server';

export async function proxy(request: NextRequest) {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if(!url||!key||!request.cookies.getAll().some(({name})=>name.startsWith('sb-')))return NextResponse.next();
  let response=NextResponse.next({request});
  const site=process.env.AUTH_REDIRECT_ORIGIN ?? process.env.SITE_URL ?? (process.env.VERCEL_URL ? 'https://'+process.env.VERCEL_URL : request.nextUrl.origin);
  const supabase=createServerClient(url,key,{
    cookieOptions:{httpOnly:true,sameSite:'lax',secure:site.startsWith('https:')},
    cookies:{
      getAll:()=>request.cookies.getAll(),
      setAll:(entries)=>{
        entries.forEach(({name,value})=>request.cookies.set(name,value));
        response=NextResponse.next({request});
        entries.forEach(({name,value,options})=>response.cookies.set(name,value,options));
      },
    },
  });
  await supabase.auth.getUser();
  response.headers.set('Cache-Control','private, no-store');
  return response;
}
export const config={matcher:['/en/account','/es/cuenta','/en/profile','/es/perfil','/en/admin','/es/administracion','/api/competition','/api/duels','/api/account/:path*']};
