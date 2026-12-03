'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isLocale, pagePath, say, type Locale } from '@/lib/i18n';
import { guestProgressInput, practiceRow } from './progress';
import { appOrigin, currentUser, neonAuth } from './auth';
import { playerQueries } from './db';

export type FormMessage = { text: string; ok: boolean };
const email=z.email().max(254);
const password=z.string().min(10).max(128);
const forms=z.enum(['signin','signup','forgot','reset','google','profile','nickname','sync','delete']);

export async function accountAction(locale:Locale, _old:FormMessage, form:FormData):Promise<FormMessage> {
  if(!isLocale(locale))return {text:'Invalid request.',ok:false};
  const t=(en:string,es:string)=>say(locale,en,es);
  const result=(en:string,es:string,ok=false)=>({text:t(en,es),ok});
  const generic=()=>result('The request could not be completed. Try again.','No se pudo completar la solicitud. Inténtalo otra vez.');
  const throttled=()=>result('Wait before requesting another email.','Espera antes de solicitar otro correo.');
  const kind=forms.safeParse(form.get('action'));
  const auth=neonAuth();
  if(!kind.success||!auth)return generic();
  const account=pagePath(locale,'account');
  const callback=appOrigin()+account;
  const address=email.safeParse(form.get('email'));
  const pass=password.safeParse(form.get('password'));
  if(kind.data==='signin'||kind.data==='signup'||kind.data==='forgot'){
    if(!address.success)return result('Enter a valid email address.','Escribe un correo electrónico válido.');
    if(kind.data==='forgot'){
      const {error}=await auth.requestPasswordReset({email:address.data,redirectTo:callback+'?mode=reset'});
      if(error?.status===429)return throttled();
      return result('If an account matches, a recovery link will be sent.','Si existe la cuenta, recibirás un enlace de recuperación.',true);
    }
    if(!pass.success)return result('Use a password of 10 to 128 characters.','Usa una contraseña de 10 a 128 caracteres.');
    if(kind.data==='signup'){
      const {data,error}=await auth.signUp.email({email:address.data,password:pass.data,name:'Kivorra player',callbackURL:callback});
      if(error?.status===429)return throttled();
      if(error||!data?.user)return generic();
      redirect(account);
    }
    const {data,error}=await auth.signIn.email({email:address.data,password:pass.data,callbackURL:callback});
    if(error||!data?.user)return result('Could not sign in. Check your credentials.','No se pudo iniciar sesión. Revisa tus credenciales.');
    redirect(account);
  }
  if(kind.data==='reset'){
    const token=z.string().min(16).max(2048).safeParse(form.get('token'));
    if(!token.success)return result('Open a valid recovery email to change your password.','Abre un correo de recuperación válido para cambiar la contraseña.');
    if(!pass.success)return result('Use a password of 10 to 128 characters.','Usa una contraseña de 10 a 128 caracteres.');
    const {error}=await auth.resetPassword({token:token.data,newPassword:pass.data});
    if(error)return result('The recovery link is invalid or expired. Request a fresh link.','El enlace de recuperación ha caducado o no es válido. Solicita otro.');
    await auth.signOut();
    redirect(account+'?mode=reset-success');
  }
  if(kind.data==='google'){
    if(process.env.GOOGLE_OAUTH_ENABLED!=='true')return generic();
    const {data,error}=await auth.signIn.social({provider:'google',callbackURL:callback});
    if(error||!data?.url)return generic();
    redirect(data.url);
  }
  const user=await currentUser();
  if(!user)return result('Sign in first.','Inicia sesión primero.');
  if(kind.data==='profile'){
    const username=z.string().trim().regex(/^[A-Za-z0-9_]{3,24}$/).safeParse(form.get('username'));
    const avatar=z.enum(['bolt','planet','spark','moon']).safeParse(form.get('avatar'));
    if(!username.success||!avatar.success)return result('Use 3–24 letters, digits or underscores.','Usa entre 3 y 24 letras, números o guiones bajos.');
    try{
      await playerQueries(user.id,(sql)=>[sql`insert into public.profiles(id,username,avatar)
        values (${user.id},${username.data},${avatar.data})
        on conflict (id) do update set username=excluded.username, avatar=excluded.avatar`]);
    }catch(error){
      if((error as {code?:string}).code==='23505')return result('That username is taken.','Ese nombre de usuario ya está en uso.');
      return generic();
    }
    revalidatePath(account);
    return result('Profile saved.','Perfil guardado.',true);
  }
  if(kind.data==='nickname'){
    const value=form.get('nickname');
    const nickname=form.get('reset')==='yes'?'':typeof value==='string'&&value.length<=64?value.trim():null;
    if(nickname===null||nickname!==''&&(!/^[A-Za-z0-9][A-Za-z0-9_-]{2,23}$/.test(nickname)||/^player-/i.test(nickname))){
      return result('Use 3–24 letters, numbers, underscores or hyphens. Start with a letter or number; Player- is reserved.','Usa de 3 a 24 letras, números, guiones bajos o guiones. Empieza por una letra o un número; Player- está reservado.');
    }
    try{
      await playerQueries(user.id,(sql)=>nickname?[sql`insert into public.player_public_nicknames(user_id,nickname)
        values (${user.id},${nickname}) on conflict (user_id) do update set nickname=excluded.nickname`]:
        [sql`delete from public.player_public_nicknames where user_id=${user.id}`]);
    }catch(error){
      if((error as {code?:string}).code==='23505')return result('That public nickname is taken.','Ese apodo público ya está en uso.');
      return generic();
    }
    revalidatePath(account);
    return nickname?result('Public nickname saved.','Apodo público guardado.',true):
      result('Generated alias restored.','Alias generado restaurado.',true);
  }
  if(kind.data==='sync'){
    const payload=form.get('state');
    if(typeof payload!=='string'||payload.length>120000)return generic();
    let state: z.infer<typeof guestProgressInput>;
    try{state=guestProgressInput.parse(JSON.parse(payload));}catch{return generic();}
    try{
      await playerQueries(user.id,(sql)=>[
        sql`insert into public.player_favorites(user_id,game)
          select ${user.id}::uuid, game from unnest(${[...new Set(state.favorites)]}::text[]) as favorite(game)
          on conflict do nothing`,
        sql`insert into public.practice_results(user_id,result_id,game,score,duration_ms,played_at,daily_date,difficulty)
          select ${user.id}::uuid,result_id,game,score,duration_ms,played_at,daily_date,difficulty
          from jsonb_to_recordset(${JSON.stringify(state.results.map((entry)=>practiceRow(user.id,entry)))}::jsonb)
          as result(result_id uuid,game text,score integer,duration_ms integer,played_at timestamptz,daily_date date,difficulty text)
          on conflict do nothing`,
      ]);
    }catch{return generic();}
    return result('Local progress copied to your account.','El progreso local se ha copiado a tu cuenta.',true);
  }
  if(kind.data==='delete'){
    if(process.env.NEON_AUTH_SELF_DELETE_ENABLED!=='true'||form.get('confirm')!=='on'||!pass.success||!user.email)return generic();
    const {error}=await auth.deleteUser({password:pass.data,callbackURL:callback});
    if(error)return result('The account could not be deleted. Check your password or contact support.','No se pudo eliminar la cuenta. Revisa tu contraseña o contacta con soporte.');
    const stillSignedIn=await currentUser();
    if(stillSignedIn)return result('The account deletion could not be confirmed.','No se pudo confirmar la eliminación de la cuenta.');
    redirect(account);
  }
  return generic();
}

export async function signOut(locale:Locale){
  if(!isLocale(locale))redirect('/en');
  const auth=neonAuth();
  await auth?.signOut();
  redirect(pagePath(locale,'account'));
}
