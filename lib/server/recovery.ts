import 'server-only';
import { createHmac,timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { appOrigin } from './supabase';

const name='kivorra_recovery';
const lifetime=600;

function sign(token:string, user:string, expiry:number) {
  return createHmac('sha256',token).update('kivorra:recover:'+user+':'+expiry).digest('base64url');
}

export async function markRecovery(user:string,token:string) {
  const expiry=Math.floor(Date.now()/1000)+lifetime;
  (await cookies()).set(name,expiry+'.'+sign(token,user,expiry),{
    httpOnly:true,sameSite:'lax',secure:appOrigin().startsWith('https:'),path:'/',maxAge:lifetime,
  });
}

export async function validRecovery(user:string,token:string) {
  const stamp=(await cookies()).get(name)?.value;
  const [time,digest]=stamp?.split('.')??[];
  const expiry=Number(time);
  const now=Math.floor(Date.now()/1000);
  if(!digest||!Number.isInteger(expiry)||expiry<now||expiry>now+lifetime)return false;
  const expected=Buffer.from(sign(token,user,expiry));
  const actual=Buffer.from(digest);
  return actual.length===expected.length&&timingSafeEqual(expected,actual);
}

export async function clearRecovery() {
  (await cookies()).delete(name);
}
