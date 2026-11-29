'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { isLocale, pagePath, say, type Locale } from '@/lib/i18n';
import { gameById } from '@/lib/catalog';
import { clearRecovery,validRecovery } from './recovery';
import { appOrigin, currentUser, privilegedClient, userClient } from './supabase';

export type FormMessage = { text: string; ok: boolean };
const email=z.email().max(254);
const password=z.string().min(10).max(128);
const forms=z.enum(['signin','signup','forgot','reset','google','profile','sync','delete']);

export async function accountAction(locale:Locale, _old:FormMessage, form:FormData):Promise<FormMessage> {
  if(!isLocale(locale))return {text:'Invalid request.',ok:false};
  const t=(en:string,es:string)=>say(locale,en,es);
  const result=(en:string,es:string,ok=false)=>({text:t(en,es),ok});
  const generic=()=>result('The request could not be completed. Try again.','No se pudo completar la solicitud. Inténtalo otra vez.');
  const kind=forms.safeParse(form.get('action'));
  if(!kind.success)return generic();
  const client=await userClient();
  if(!client)return generic();
  const account = pagePath(locale,'account');
  const callback = appOrigin()+'/auth/callback?lang='+locale;
  const address=email.safeParse(form.get('email'));
  const pass=password.safeParse(form.get('password'));
  if(kind.data==='signin'||kind.data==='signup'||kind.data==='forgot'){
    if(!address.success)return result('Enter a valid email address.','Escribe un correo electrónico válido.');
    if(kind.data==='forgot'){
      const {error}=await client.auth.resetPasswordForEmail(address.data,{redirectTo:callback+'&mode=reset'});
      if(error&&error.status===429)return result('Wait before requesting another email.','Espera antes de solicitar otro correo.');
      return result('If an account matches, a recovery link will be sent.','Si existe la cuenta, recibirás un enlace de recuperación.',true);
    }
    if(!pass.success)return result('Use a password of 10 to 128 characters.','Usa una contraseña de 10 a 128 caracteres.');
    if(kind.data==='signup'){
      const {error}=await client.auth.signUp({email:address.data,password:pass.data,options:{emailRedirectTo:callback}});
      if(error&&error.status===429)return result('Wait before requesting another email.','Espera antes de solicitar otro correo.');
      if(error)return generic();
      return result('Check your inbox for a confirmation link.','Busca en tu correo el enlace de confirmación.',true);
    }
    const {error}=await client.auth.signInWithPassword({email:address.data,password:pass.data});
    if(error)return result('Could not sign in. Check your credentials and confirm your email.','No se pudo iniciar sesión. Revisa tus credenciales y confirma tu correo.');
    redirect(account);
  }
  if(kind.data==='google'){
    if(process.env.GOOGLE_OAUTH_ENABLED!=='true')return generic();
    const {data,error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:callback}});
    if(error||!data.url)return generic();
    redirect(data.url);
  }
  const identity=await currentUser();
  if(!identity)return result('Sign in first.','Inicia sesión primero.');
  if(kind.data==='reset'){
    const {data:{session}}=await client.auth.getSession();
    if(!session||!await validRecovery(identity.user.id,session.access_token)){
      return result('Open a valid recovery email to change your password.','Abre un correo de recuperación válido para cambiar la contraseña.');
    }
    if(!pass.success)return result('Use a password of 10 to 128 characters.','Usa una contraseña de 10 a 128 caracteres.');
    const {error}=await client.auth.updateUser({password:pass.data});
    if(error)return generic();
    await clearRecovery();
    redirect(account);
  }
  if(kind.data==='profile'){
    const username=z.string().trim().regex(/^[A-Za-z0-9_]{3,24}$/).safeParse(form.get('username'));
    const avatar=z.enum(['bolt','planet','spark','moon']).safeParse(form.get('avatar'));
    if(!username.success||!avatar.success)return result('Use 3–24 letters, digits or underscores.','Usa entre 3 y 24 letras, números o guiones bajos.');
    const values={username:username.data,avatar:avatar.data,ranking_visible:form.get('ranking')==='on'};
    const existing=await client.from('profiles').select('id').eq('id',identity.user.id).maybeSingle();
    if(existing.error)return generic();
    const {error}=existing.data ? await client.from('profiles').update(values).eq('id',identity.user.id) :
      await client.from('profiles').insert({id:identity.user.id,...values});
    if(error?.code==='23505')return result('That username is taken.','Ese nombre de usuario ya está en uso.');
    if(error)return generic();
    revalidatePath(account);
    return result('Profile saved.','Perfil guardado.',true);
  }
  if(kind.data==='sync'){
    const payload=form.get('state');
    if(typeof payload!=='string'||payload.length>120000)return generic();
    const date=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value)=>Number.isFinite(Date.parse(value)));
    const schema=z.object({
      favorites:z.array(z.string().refine((id)=>Boolean(gameById(id)))).max(30),
      results:z.array(z.object({
        id:z.uuid(), game:z.string().refine((id)=>Boolean(gameById(id))), score:z.number().int().min(0).max(1e6),
        minutesMs:z.number().int().min(0).max(86400000), time:z.number().int().min(0).max(Date.now()+300000),
        day:date.optional(), difficulty:z.enum(['easy','standard','hard']),
      })).max(350),
    });
    let state: z.infer<typeof schema>;
    try{state=schema.parse(JSON.parse(payload));}catch{return generic();}
    const uid=identity.user.id;
    if(state.favorites.length){
      const {error}=await client.from('player_favorites').upsert([...new Set(state.favorites)].map((game)=>({user_id:uid,game})),{ignoreDuplicates:true});
      if(error)return generic();
    }
    if(state.results.length){
      const {error}=await client.from('practice_results').upsert([...new Map(state.results.map((entry)=>[entry.id,entry])).values()].map((entry)=>({
        user_id:uid,result_id:entry.id,game:entry.game,score:entry.score,duration_ms:entry.minutesMs,
        played_at:new Date(entry.time).toISOString(),daily_date:entry.day??null,difficulty:entry.difficulty,
      })),{ignoreDuplicates:true});
      if(error)return generic();
    }
    return result('Local progress copied to your account.','El progreso local se ha copiado a tu cuenta.',true);
  }
  if(kind.data==='delete'){
    const privileged=privilegedClient();
    if(!privileged||form.get('confirm')!=='on'||!pass.success||!identity.user.email)return generic();
    const reauth=await client.auth.signInWithPassword({email:identity.user.email,password:pass.data});
    if(reauth.error)return result('Confirm your current password to delete the account.','Confirma tu contraseña actual para eliminar la cuenta.');
    const {error}=await privileged.auth.admin.deleteUser(identity.user.id);
    if(error)return generic();
    await client.auth.signOut({scope:'local'});
    redirect(account);
  }
  return generic();
}

export async function signOut(locale:Locale){
  if(!isLocale(locale))redirect('/en');
  const client=await userClient();
  await client?.auth.signOut({scope:'local'});
  await clearRecovery();
  redirect(pagePath(locale,'account'));
}
