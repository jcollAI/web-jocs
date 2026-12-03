'use client';

import { gameById,gamePath } from '@/lib/catalog';

import { useState } from 'react';
import Link from 'next/link';
import { Clipboard, UsersRound } from 'lucide-react';
import { pagePath,say,type Locale } from '@/lib/i18n';
import type { RankedChallenge } from '@/lib/server/ranked';

type Room={code:string;challenge:RankedChallenge;utc_day:string;seat:'host'|'guest';joined:boolean;
  host_score:number|null;guest_score:number|null;expired:boolean};
type Action={action:'create';challenge:RankedChallenge}|{action:'join'|'view';code:string};

export function Duels({locale,invitation}:{locale:Locale;invitation?:string}){
  const t=(en:string,es:string)=>say(locale,en,es);
  const [code,setCode]=useState(invitation??'');
  const [challenge,setChallenge]=useState<RankedChallenge>('world');
  const [room,setRoom]=useState<Room>();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [link,setLink]=useState('');
  const path=pagePath(locale,'duels');
  async function send(data:Action){
    setBusy(true);setMessage('');setLink('');
    try{
      const response=await fetch('/api/duels',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      const result=await response.json();
      if(response.ok){setRoom(result.room);setCode(result.room.code);}
      else setMessage(response.status===401?t('Sign in to join or host a duel.','Inicia sesión para unirte o crear un duelo.'):
        response.status===404?t('That room cannot be opened. Check the code and today’s date.','No se pudo abrir la sala. Comprueba el código y la fecha de hoy.'):
        response.status===429?t('You’ve reached today’s room limit.','Has alcanzado el límite de salas de hoy.'):
        t('The room is temporarily unavailable.','La sala no está disponible temporalmente.'));
    }catch{setMessage(t('Check your connection and try again.','Comprueba tu conexión e inténtalo de nuevo.'));}
    finally{setBusy(false);}
  }
  return <>
    {message&&<p className="error-text" role="status">{message} <Link className="text-link" href={pagePath(locale,'account')}>{t('Account','Cuenta')}</Link></p>}
    {room?<section className="prose-panel">
      <h2><UsersRound size={21} style={{display:'inline'}}/> {room.challenge==='world'?t('World capitals duel','Duelo de capitales'):t('Football duel','Duelo de fútbol')}</h2>
      <p>{room.utc_day} UTC · {room.expired?t('Expired','Caducado'):room.joined?t('Two players joined','Dos jugadores en la sala'):t('Waiting for your opponent','Esperando al oponente')}</p>
      <div className="row">
        {!room.expired&&<Link className="btn primary" href={gamePath(locale,gameById(room.challenge==='football'?'football-journey':'capital-challenge')!)+'#competitive'}>{t('Play the ranked round','Jugar la ronda clasificatoria')}</Link>}
        <button className="btn secondary" type="button" disabled={busy} onClick={()=>void send({action:'view',code:room.code})}>{t('Refresh scores','Actualizar puntuaciones')}</button>
        {!room.expired&&!room.joined&&room.seat==='host'&&<button className="btn secondary" type="button" onClick={async()=>{
          const url=new URL(path+'?code='+room.code,window.location.origin).href;
          setLink(url);
          try{await navigator.clipboard.writeText(url);}catch{ /* The read-only field still exposes the share link. */ }
        }}><Clipboard size={16}/>{t('Copy invitation','Copiar invitación')}</button>}
      </div>
      <p style={{marginTop:12}}>{t('Room code','Código de sala')} <code>{room.code}</code></p>
      {link&&<label className="field">{t('Invitation link','Enlace de invitación')}<input readOnly value={link}/></label>}
      <div className="record-list"><div><span>{t('Host','Anfitrión')}{room.seat==='host'?' · '+t('You','Tú'):''}</span><strong>{room.host_score??'—'}</strong></div>
        <div><span>{t('Guest','Invitado')}{room.seat==='guest'?' · '+t('You','Tú'):''}</span><strong>{room.guest_score??'—'}</strong></div></div>
      <div style={{marginTop:12}}><button className="btn secondary" type="button" onClick={()=>setRoom(undefined)}>{t('Switch room','Cambiar de sala')}</button></div>
    </section>:<>
      <form className="form-stack prose-panel" onSubmit={(event)=>{event.preventDefault();void send({action:'join',code});}}>
        <h2>{t('Join a private room','Entrar en una sala privada')}</h2>
        <label className="field">{t('Room code','Código de sala')}<input value={code} onChange={(event)=>setCode(event.target.value.toUpperCase())}
          pattern="[A-F0-9]{16}" maxLength={16} required autoComplete="off"/></label>
        <div className="row"><button className="btn primary" disabled={busy} type="submit">{t('Join room','Entrar en la sala')}</button></div>
      </form>
      <form className="form-stack prose-panel" onSubmit={(event)=>{event.preventDefault();void send({action:'create',challenge});}}>
        <h2>{t('Create a room','Crear una sala')}</h2>
        <label className="field">{t('Challenge','Reto')}<select value={challenge} onChange={(event)=>setChallenge(event.target.value as RankedChallenge)}>
          <option value="world">{t('World capitals','Capitales del mundo')}</option><option value="football">{t('Football','Fútbol')}</option>
        </select></label>
        <button className="btn primary" type="submit" disabled={busy}>{t('Create invite','Crear invitación')}</button>
      </form>
    </>}
  </>;
}
