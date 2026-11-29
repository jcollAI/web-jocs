import { NextResponse, type NextRequest } from 'next/server';
import { appOrigin, userClient } from '@/lib/server/supabase';
import { markRecovery } from '@/lib/server/recovery';
import { isLocale, pagePath } from '@/lib/i18n';

export async function GET(request:NextRequest) {
  const query=request.nextUrl.searchParams;
  const locale=query.get('lang')??'en';
  const lang=isLocale(locale)?locale:'en';
  const path=pagePath(lang,'account');
  const client=await userClient();
  const code=query.get('code');
  const reset=query.get('mode')==='reset';
  const verified=code&&code.length<1024&&client?await client.auth.exchangeCodeForSession(code):null;
  if(reset&&verified?.data.session&&verified.data.user){
    await markRecovery(verified.data.user.id,verified.data.session.access_token);
  }
  return NextResponse.redirect(new URL(path+(verified&&!verified.error?(reset?'?mode=reset':''):'?mode=invalid-link'),appOrigin()));
}
