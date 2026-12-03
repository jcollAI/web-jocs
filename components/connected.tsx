'use client';

import { useActionState, useEffect, useState } from 'react';
import Link from 'next/link';
import { Check, Lock, Shield, Trophy } from 'lucide-react';
import { accountAction, type FormMessage } from '@/lib/server/account-actions';
import type { RankedChallenge, RankedView } from '@/lib/server/ranked';
import type { Text, Locale } from '@/lib/i18n';
import { pagePath,say } from '@/lib/i18n';
import { announceArcadeSession, forgetArcadeAccount, refreshArcadeAccount, useGuestArcade } from '@/lib/storage';

const initial:FormMessage={ text:'',ok:false };
const tFor=(locale:Locale)=>(en:string,es:string)=>say(locale,en,es);

export function AccountForm({ locale,mode,google,token }: { locale:Locale;mode:'signin'|'signup'|'forgot'|'reset';google:boolean;token?:string }){
  const t=tFor(locale);
  const [message,action,pending]=useActionState(accountAction.bind(null,locale),initial);
  const label=mode==='signin'?t('Sign in','Iniciar sesión'):mode==='signup'?t('Create account','Crear cuenta'):
    mode==='forgot'?t('Send recovery email','Enviar correo de recuperación'):t('Save new password','Guardar nueva contraseña');
  const path=pagePath(locale,'account');
  useEffect(()=>{
    if(mode!=='reset')forgetArcadeAccount();
    announceArcadeSession(mode==='reset');
  },[mode]);
  return <div className="prose-panel">
    <h2>{label}</h2>
    {(mode==='signup'||mode==='signin'&&google)&&<p>{t('Your game counts, session time and verified scores appear automatically on public leaderboards under a generated alias or a public nickname you choose in your account. Your email, private profile and full practice history stay private.','Tu número de partidas, tiempo de sesión y puntuaciones verificadas aparecen automáticamente en las clasificaciones públicas con un alias generado o un apodo público que elijas en tu cuenta. Tu correo, perfil privado e historial completo de práctica no se publican.')}</p>}
    <form className="form-stack" action={action}>
      <input type="hidden" name="action" value={mode}/>
      {mode!=='reset'&&<label className="field">{t('Email','Correo electrónico')}<input type="email" name="email" maxLength={254} required autoComplete="email"/></label>}
      {mode==='reset'&&<input type="hidden" name="token" value={token??''}/>}
      {mode!=='forgot'&&<label className="field">{mode==='reset'?t('New password','Nueva contraseña'):t('Password','Contraseña')}<input type="password" name="password" required minLength={10} maxLength={128}
        autoComplete={mode==='signin'?'current-password':'new-password'}/></label>}
      <button className="btn primary" type="submit" disabled={pending}>{label}</button>
    </form>
    {mode==='signin'&&google&&<form action={action} className="home-section">
      <input type="hidden" name="action" value="google"/><button className="btn secondary" type="submit">{t('Continue with Google','Continuar con Google')}</button>
    </form>}
    {message.text&&<p className={message.ok?'success-text':'error-text'} role="status">{message.text}</p>}
    {mode!=='reset'&&<div className="row" style={{marginTop:14}}>
      {mode!=='signin'&&<Link href={path}>{t('Sign in','Iniciar sesión')}</Link>}
      {mode!=='signup'&&<Link href={path+'?mode=signup'}>{t('Create account','Crear cuenta')}</Link>}
      {mode!=='forgot'&&<Link href={path+'?mode=forgot'}>{t('Forgot password?','¿Olvidaste tu contraseña?')}</Link>}
    </div>}
  </div>;
}

export function ProfileForm({ locale, profile }: { locale:Locale;profile?: {username:string;avatar:string} }){
  const t=tFor(locale);
  const [message,action,pending]=useActionState(accountAction.bind(null,locale),initial);
  return <div className="prose-panel">
    <h2>{t('Your profile','Tu perfil')}</h2>
    <p>{t('Your username, avatar and full practice history stay private.','Tu nombre de usuario, avatar e historial completo de práctica no se publican.')}</p>
    <form className="form-stack" action={action}>
      <input type="hidden" name="action" value="profile"/>
      <label className="field">{t('Username','Nombre de usuario')}<input name="username" minLength={3} maxLength={24} pattern="[A-Za-z0-9_]{3,24}" defaultValue={profile?.username} required/></label>
      <label className="field">{t('Avatar','Avatar')}<select name="avatar" defaultValue={profile?.avatar??'bolt'}>
        <option value="bolt">{t('Bolt','Rayo')}</option><option value="planet">{t('Planet','Planeta')}</option><option value="spark">{t('Spark','Chispa')}</option><option value="moon">{t('Moon','Luna')}</option>
      </select></label>
      <button className="btn primary" type="submit" disabled={pending}>{t('Save profile','Guardar perfil')}</button>
    </form>
    {message.text&&<p role="status" className={message.ok?'success-text':'error-text'}>{message.text}</p>}
  </div>;
}

export function PublicNickname({locale, nickname, rankingAlias}: {locale:Locale;nickname?:string;rankingAlias?:string}){
  const t=tFor(locale);
  const [message,action,pending]=useActionState(accountAction.bind(null,locale),initial);
  return <section className="prose-panel" aria-labelledby="public-nickname-title">
    <h2 id="public-nickname-title">{t('Public ranking nickname','Apodo público en clasificaciones')}</h2>
    <p>{t('This name appears next to your results on all public leaderboards. Do not include personal information. If you leave it blank, rankings show your generated alias.','Este nombre aparece junto a tus resultados en todas las clasificaciones públicas. No incluyas información personal. Si lo dejas en blanco, se mostrará tu alias generado.')}</p>
    {rankingAlias&&<p>{t('Your ranking alias:','Tu alias en la clasificación:')} <strong>{rankingAlias}</strong></p>}
    <form className="form-stack" action={action}>
      <input type="hidden" name="action" value="nickname"/>
      <label className="field">{t('Public nickname','Apodo público')}
        <input key={nickname??''} name="nickname" defaultValue={nickname} maxLength={24} autoComplete="off"
          aria-describedby="public-nickname-help"/>
      </label>
      <p id="public-nickname-help">{t('Optional. Use 3–24 letters, numbers, hyphens or underscores. Start with a letter or number.','Opcional. Usa de 3 a 24 letras, números, guiones o guiones bajos. Empieza por una letra o un número.')}</p>
      <div className="row">
        <button className="btn primary" type="submit" disabled={pending}>{t('Save public nickname','Guardar apodo público')}</button>
      </div>
    </form>
    {nickname&&<form action={action} className="row">
      <input type="hidden" name="action" value="nickname"/>
      <input type="hidden" name="reset" value="yes"/>
      <button className="btn secondary" type="submit" disabled={pending}>{t('Use generated alias','Usar alias generado')}</button>
    </form>}
    {message.text&&<p role="status" className={message.ok?'success-text':'error-text'}>{message.text}</p>}
  </section>;
}

export function AccountData({ locale,deletion }: { locale:Locale;deletion:boolean }){
  const t=tFor(locale);
  const state=useGuestArcade();
  const [message,action,pending]=useActionState(accountAction.bind(null,locale),initial);
  const [deleteMessage,deleteAction,deleting]=useActionState(accountAction.bind(null,locale),initial);
  useEffect(()=>{
    void refreshArcadeAccount();
    announceArcadeSession(true);
  },[]);
  useEffect(()=>{if(message.ok)void refreshArcadeAccount();},[message]);
  return <div className="prose-panel">
    <h2>{t('Your data','Tus datos')}</h2>
    <p>{t('Signed-in practice progress syncs between devices. You can also copy guest favorites and records from this browser. Practice scores do not appear on competitive leaderboards.','El progreso con sesión iniciada se sincroniza entre dispositivos. También puedes copiar los favoritos y récords de invitado de este navegador. Las puntuaciones de práctica no aparecen en las clasificaciones competitivas.')}</p>
    <div className="row">
      <form action={action}><input type="hidden" name="action" value="sync"/><input type="hidden" name="state" value={JSON.stringify({favorites:state.favorites,results:state.results})}/>
        <button className="btn secondary" disabled={pending||!state.favorites.length&&!state.results.length} type="submit">{t('Copy local progress','Copiar progreso local')}</button></form>
      <a className="btn secondary" href="/api/account/export" download>{t('Export account data','Exportar datos de la cuenta')}</a>
    </div>
    {message.text&&<p role="status" className={message.ok?'success-text':'error-text'}>{message.text}</p>}
    {deletion&&<details className="home-section"><summary>{t('Delete account','Eliminar cuenta')}</summary>
      <p>{t('This permanently removes your account data from the server.','Esta acción elimina definitivamente los datos de tu cuenta del servidor.')}</p>
      <form className="form-stack" action={deleteAction}>
        <input type="hidden" name="action" value="delete"/>
        <label className="field">{t('Current password','Contraseña actual')}<input type="password" name="password" autoComplete="current-password" required minLength={10} maxLength={128}/></label>
        <label className="confirm-line"><input type="checkbox" name="confirm" required/>{t('Confirm permanent deletion','Confirmar eliminación permanente')}</label>
        <button className="btn danger" type="submit" disabled={deleting}>{t('Delete my account','Eliminar mi cuenta')}</button>
      </form>
      {deleteMessage.text&&<p role="status" className="error-text">{deleteMessage.text}</p>}
    </details>}
  </div>;
}

export function Feedback({locale,game,ready}:{locale:Locale;game?:string;ready:boolean}){
  const t=tFor(locale);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [ok,setOk]=useState(false);
  if(!ready)return <div className="prose-panel"><p>{t('The feedback inbox is unavailable in this preview.','El buzón de comentarios no está disponible en esta vista previa.')}</p></div>;
  return <form className="form-stack prose-panel" onSubmit={async(event)=>{
    event.preventDefault();
    const form=event.currentTarget;
    const body=String(new FormData(form).get('body')??'');
    setBusy(true);
    try{
      const response=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({body,game})});
      setOk(response.ok);
      setMessage(response.ok?t('Your feedback was saved.','Se han guardado tus comentarios.'):response.status===429?
        t('Wait before sending another report.','Espera antes de enviar otro informe.'):t('The report could not be saved.','No se pudo guardar el informe.'));
      if(response.ok)form.reset();
    }catch{setOk(false);setMessage(t('Check your connection and try again.','Comprueba tu conexión e inténtalo de nuevo.'));}
    finally{setBusy(false);}
  }}>
    <label className="field">{t('What did you notice?','¿Qué has observado?')}<textarea name="body" required minLength={10} maxLength={1200}/></label>
    <button type="submit" className="btn primary" disabled={busy}>{t('Send feedback','Enviar comentarios')}</button>
    {message&&<p role="status" className={ok?'success-text':'error-text'}>{message}</p>}
  </form>;
}

type RankedInput={action:'start';challenge:RankedChallenge}|{action:'answer';run:string;round:number;value:string};
export function RankedSession({locale,challenge,available,onComplete}:{locale:Locale;challenge:RankedChallenge;available:boolean;onComplete?:()=>void}){
  const t=tFor(locale);
  const [view,setView]=useState<RankedView>();
  const [answer,setAnswer]=useState('');
  const [feedback,setFeedback]=useState<{correct:boolean;explanation:Text}>();
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  if(!available)return <div className="prose-panel"><Lock size={22}/><p>{t('Online competitions are unavailable in this guest preview. You can still play the daily practice challenges.','Las competiciones en línea no están disponibles en esta vista previa. Puedes jugar los retos diarios de práctica.')}</p>
    <Link className="btn secondary" href={pagePath(locale,'daily')}>{t('Daily challenges','Retos diarios')}</Link></div>;
  async function send(payload:RankedInput){
    setBusy(true);setMessage('');
    try{
      const response=await fetch('/api/competition',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
      const result=await response.json();
      if(response.ok){setAnswer('');setView(result.view);setFeedback(result.feedback);if(result.view?.state==='complete')onComplete?.();}
      else if(response.status===401)setMessage(t('Sign in to enter a leaderboard run.','Inicia sesión para competir.'));
      else if(result.error==='fast')setMessage(t('Wait a moment before answering.','Espera un momento antes de responder.'));
      else setMessage(t('The competition request failed.','No se pudo procesar la solicitud.'));
    }catch{setMessage(t('Check your connection and try again.','Comprueba tu conexión e inténtalo de nuevo.'));}
    finally{setBusy(false);}
  }
  const question=view?.question;
  return <div className="prose-panel exercise">
    <h2><Shield size={22} style={{display:'inline'}}/> {t('Verified run','Partida verificada')}</h2>
    {!view&&<div><button className="btn primary" type="button" disabled={busy} onClick={()=>void send({action:'start',challenge})}>{t('Start ranked run','Empezar partida clasificatoria')}</button></div>}
    {message&&<p role="status" className="error-text">{message} <Link href={pagePath(locale,'account')}>{t('Account','Cuenta')}</Link></p>}
    {feedback&&<p role="status" className={feedback.correct?'success-text':'error-text'}>{feedback.correct?<Check size={15} style={{display:'inline'}}/>:null} {feedback.explanation[locale]}</p>}
    {view?.state==='expired'&&<p>{t('This attempt expired. A new one opens at 00:00 UTC.','El intento ha caducado. Habrá uno nuevo a las 00:00 UTC.')}</p>}
    {view?.state==='complete'&&<div className="row"><Trophy size={20}/><strong>{t('Verified score','Puntuación verificada')} · {view.score} / 500</strong></div>}
    {view&&question&&<form className="form-stack" onSubmit={(event)=>{
      event.preventDefault();
      if(answer)void send({action:'answer',run:view.id,round:view.round,value:answer});
    }}>
      <span className="counter">{view.day} · {view.round+1}/5</span><p>{question.prompt[locale]}</p>
      {question.choices?<div className="options-grid">{question.choices.map((choice,i)=><button key={i} className="option" type="button" disabled={busy}
        onClick={()=>void send({action:'answer',run:view.id,round:view.round,value:String(i)})}>{choice[locale]}</button>)}</div>:
        <><label className="field">{t('Player name','Nombre del futbolista')}<input maxLength={90} value={answer} onChange={(event)=>setAnswer(event.target.value)} required/></label>
          <button type="submit" className="btn primary" disabled={busy}>{t('Submit answer','Enviar respuesta')}</button></>}
    </form>}
  </div>;
}
