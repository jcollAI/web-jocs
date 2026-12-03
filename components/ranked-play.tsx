'use client';

import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { Trophy } from 'lucide-react';
import { pagePath, say, type Locale } from '@/lib/i18n';
import { orbBottomAt, orbPositionAt, orbTargetAt } from '@/lib/games/ranked-orb-motion';
import type { RankBoard, RankMetric, RankedPlayGame, RankedPlayRow, RankedPlayView } from '@/lib/games/ranked-play';
import { gameActivityEvent } from '@/lib/games/activity-client';
import mapPaths from '@/lib/games/world-map.json';
import { formatDuration } from './game-activity';

type Listing={rankings:RankedPlayRow[];total:number;page:number;playable:boolean;metric:RankMetric};
type Input={action:'start'}|{action:'move';run:string;revision:number;value:string};
const endpoint='/api/ranked-play';

function OrbMotion({motion}:{motion:NonNullable<RankBoard['motion']>}){
  const orb=useRef<HTMLSpanElement>(null),target=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const initial=performance.now();
    let frame=0;
    function animate(now:number){
      const offset=now-initial,elapsed=motion.elapsedMs+offset;
      if(orb.current){orb.current.style.left=orbPositionAt(elapsed)+'%';
        orb.current.style.bottom=orbBottomAt(motion.flightElapsedMs===undefined?undefined:motion.flightElapsedMs+offset)+'%';}
      if(target.current)target.current.style.left=orbTargetAt(motion.targetBase,elapsed)+'%';
      frame=requestAnimationFrame(animate);
    }
    frame=requestAnimationFrame(animate);
    return ()=>cancelAnimationFrame(frame);
  },[motion]);
  return <div className="rank-orb-track" role="img" aria-label={motion.label}><span className="rank-orb-target" ref={target}/><span className="rank-orb-player" ref={orb}/></div>;
}

function RankedMap({map,onMove}:{map:NonNullable<RankBoard['map']>;onMove:(value:string)=>void}){
  const options=new Map(map.candidates.map(c=>[c.iso.toLowerCase(),c]));
  return <svg className="map-svg" viewBox="0 0 720 312" role="img" aria-label={map.label}>
    {mapPaths.map(([iso,d])=>{const c=options.get(iso.toLowerCase());return <path key={iso} d={d} fillRule="evenodd"
      className={c?'selectable':undefined} onClick={c?()=>onMove(c.value):undefined}/>;})}
    {map.candidates.map(c=>{const path=mapPaths.find(([iso])=>iso.toLowerCase()===c.iso.toLowerCase())?.[1]??'';
      const [x,y]=path.slice(2).split(' ')[0].split(',').map(Number);
      return Number.isFinite(x)&&Number.isFinite(y)?<g key={c.value} style={{cursor:'pointer'}} onClick={()=>onMove(c.value)}>
        <circle cx={x} cy={y} r={8} fill="#332168" stroke="#e2d7ff" strokeWidth="1"/>
        <text x={x} y={y+3} textAnchor="middle" fill="white" fontSize="9">{c.label}</text>
      </g>:null;})}
  </svg>;
}

export function RankedPlay({game,locale}:{game:RankedPlayGame;locale:Locale}){
  const t=(en:string,es:string)=>say(locale,en,es);
  const [listing,setListing]=useState<Listing|null|undefined>();
  const [view,setView]=useState<RankedPlayView>();
  const [notice,setNotice]=useState<string>();
  const [guess,setGuess]=useState('');
  const [busy,setBusy]=useState(false);
  const pending=useRef(false), lastResponse=useRef(0), arena=useRef<HTMLDivElement>(null);
  const posted=useRef(new Set<string>());

  const refresh=useCallback(async(page=1,signal?:AbortSignal)=>{
    try{
      const response=await fetch(endpoint+'?'+new URLSearchParams({game,locale,page:String(page)}),{signal,cache:'no-store'});
      const data=response.ok?await response.json():null;
      if(!signal?.aborted)setListing(data&&Array.isArray(data.rankings)?data as Listing:null);
    }catch{if(!signal?.aborted)setListing(null);}
  },[game,locale]);

  useEffect(()=>{const c=new AbortController();void Promise.resolve().then(()=>refresh(1,c.signal));return ()=>c.abort();},[refresh]);

  const send=useCallback(async(input:Input)=>{
    if(pending.current)return;
    pending.current=true;setBusy(true);setNotice(undefined);
    try{
      const r=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...input,game,locale}),signal:AbortSignal.timeout(12000)});
      const data=await r.json();
      if(data.view){lastResponse.current=performance.now();setView(data.view);}
      if(r.ok){
        if(input.action==='start')requestAnimationFrame(()=>arena.current?.focus({preventScroll:true}));
        if(input.action==='move')setGuess('');
        if(data.view?.state==='complete'&&!posted.current.has(data.view.run)){
          posted.current.add(data.view.run);void refresh();
          window.dispatchEvent(new CustomEvent(gameActivityEvent,{detail:game}));
        }
      }else if(!data.view&&r.status===409){setNotice('resume');}
      else if(data.error!=='fast'&&data.error!=='stale'){setNotice(data.error??'unavailable');}
    }catch{setNotice('resume');}
    finally{pending.current=false;setBusy(false);}
  },[game,locale,refresh]);

  const board=view?.board;
  const move=useCallback((value:string)=>{
    if(view?.state==='playing')void send({action:'move',run:view.run,revision:view.revision,value});
  },[send,view]);

  useEffect(()=>{
    if(!board?.auto||busy||notice==='resume')return;
    const auto=board.auto, elapsed=performance.now()-lastResponse.current;
    const timer=window.setTimeout(()=>move(auto.value),Math.max(85,auto.delayMs-elapsed));
    return ()=>window.clearTimeout(timer);
  },[board,busy,notice,move]);

  function handleKeys(event:KeyboardEvent<HTMLDivElement>){
    if(event.altKey||event.metaKey||event.ctrlKey||event.repeat)return;
    if(event.target instanceof HTMLElement&&event.target.closest('input, textarea, select, [contenteditable="true"]'))return;
    if(event.target instanceof HTMLButtonElement&&(event.key===' '||event.key==='Enter'))return;
    const target=board?.buttons?.find(b=>!b.disabled&&b.keys?.some(k=>k===event.key||k.toLowerCase()===event.key.toLowerCase()||k==='Space'&&event.code==='Space'));
    if(target){event.preventDefault();move(target.value);}
  }

  function display(metric:RankMetric,best:number){
    return metric==='time'?(game==='reaction-test'?best+' ms':(best/1000).toLocaleString(locale,{maximumFractionDigits:2})+' s'):
      metric==='moves'?best+' '+t('moves','movimientos'):
      metric==='correct'?best+' '+t('correct','aciertos'):best+' '+t('pts','pts');
  }
  const accuracyLabel:Partial<Record<RankedPlayGame, [string,string]>>={
    'starting-eleven':['correct players','jugadores acertados'], 'football-grid':['squares solved','casillas resueltas'],
    'touchline-rivals':['squares claimed','casillas ganadas'], 'map-finder':['correct locations','lugares acertados'],
    'word-search':['words found','palabras encontradas'], 'seven-letters':['words found','palabras encontradas'],
    'aim-challenge':['hits','aciertos'], 'snake':['sparks collected','chispas recogidas'], 'falling-blocks':['rows cleared','filas despejadas'],
    'endless-jump':['successful jumps','saltos completados'],
  };
  const counted=accuracyLabel[game];
  const lastPage=Math.max(1,Math.ceil((listing?.total??0)/50));
  const resultBest=view?.result&&(view.metric==='moves'?view.result.moves??view.result.score:view.result.score);

  return <section className="prose-panel game-leaderboard" aria-labelledby="game-ranking-title" id="competitive">
    <h2 id="game-ranking-title"><Trophy size={21} aria-hidden="true"/> {t('Game leaderboard','Clasificación del juego')}</h2>
    <p>{t('Play the ranked version below to post your result automatically. The server checks every move; practice above does not count towards this leaderboard. One ranked attempt per day and language.','Juega la versión competitiva para publicar tu resultado automáticamente. El servidor comprueba cada jugada. La práctica no cuenta para esta clasificación. Un intento competitivo al día por idioma.')}</p>
    {listing===undefined?<p role="status">{t('Loading verified scores…','Cargando puntuaciones verificadas…')}</p>:
    listing===null||!listing.playable?<p role="status">{t('Ranked play is unavailable. You can still practice above.','El modo competitivo no está disponible. Puedes practicar arriba.')}</p>:<>
      <div className="rank-arena" tabIndex={-1} ref={arena} onKeyDown={handleKeys} aria-label={t('Ranked game','Partida competitiva')}>
        {!view&&<button type="button" className="btn primary" disabled={busy} onClick={()=>void send({action:'start'})}>{t('Start ranked run','Empezar partida competitiva')}</button>}
        {view?.state==='complete'&&resultBest!==undefined&&<p role="status"><strong>{t('Verified result','Resultado verificado')}: {display(view.metric,resultBest)}</strong></p>}
        {view?.state==='expired'&&<p role="status">{t('This ranked run has expired. Try again after the daily reset (UTC).','La partida ha caducado. Vuelve a intentarlo tras el reinicio diario (UTC).')}</p>}
        {view?.state==='playing'&&board&&<>
          <h3>{board.prompt}</h3>
          {board.detail&&<p className="rank-details">{board.detail}</p>}
          {board.map&&<RankedMap map={board.map} onMove={move}/>}
          {board.motion&&<OrbMotion motion={board.motion}/>}
          {board.grid&&<div className="rank-grid" style={{'--rank-columns':board.grid.columns} as CSSProperties}>
            {board.grid.cells.map((c,i)=>{
              const style=c.asset?.startsWith('/')&&!c.asset.startsWith('//')?{backgroundImage:'url('+JSON.stringify(c.asset)+')',
                backgroundPosition:c.imagePosition,backgroundSize:c.imageSize}:undefined;
              const cls='rank-cell'+(c.tone?' rank-tone-'+c.tone:'');
              return c.value!==undefined?<button key={i} type="button" className={cls} style={style} aria-label={c.aria}
                disabled={c.disabled} onClick={()=>move(c.value!)}>{c.label}</button>:
                <span key={i} className={cls} style={style} aria-label={c.aria}>{c.label}</span>;
            })}
          </div>}
          {board.input&&<form className="rank-input" onSubmit={e=>{e.preventDefault();if(guess.trim())move((board.input?.prefix??'')+guess.trim());}}>
            <label className="field">{board.input.label}<input value={guess} onChange={e=>setGuess(e.target.value)}
              placeholder={board.input.placeholder} maxLength={board.input.maxLength??120} autoComplete="off" required/></label>
            <button type="submit" className="btn primary" disabled={busy}>{t('Submit','Enviar')}</button>
          </form>}
          {board.buttons&&<div className="row rank-actions">{board.buttons.map(b=><button type="button" key={b.value}
            className={'btn secondary'+(b.tone?' rank-tone-'+b.tone:'')} aria-label={b.aria} disabled={b.disabled} onClick={()=>move(b.value)}>{b.label}</button>)}</div>}
        </>}
        {notice==='signin'&&<p role="status"><Link href={pagePath(locale,'account')}>{t('Sign in to enter ranked play','Inicia sesión para competir')}</Link></p>}
        {notice==='resume'&&<p role="status">{t('The connection was interrupted.','Se ha interrumpido la conexión.')} <button className="btn secondary" onClick={()=>void send({action:'start'})}>{t('Resume','Continuar')}</button></p>}
        {notice&&notice!=='signin'&&notice!=='resume'&&<p role="status">{notice==='invalid-move'?t('That move is not available.','Esa jugada no está disponible.'):t('The game could not respond. Try again.','El juego no pudo responder. Inténtalo otra vez.')}</p>}
      </div>
      {listing.rankings.length?<ol className="game-ranking-list" start={(listing.page-1)*50+1}>{listing.rankings.map(r=><li key={r.alias}>
        <span className="game-ranking-position">{r.place}</span>
        <div><strong className="game-ranking-name">{r.alias}</strong><p>{display(listing.metric,r.best)} · {r.gamesPlayed} {t('ranked runs','partidas competitivas')} · {formatDuration(r.durationMs)}{counted?' · '+r.correct+' '+t(...counted):''}</p></div>
      </li>)}</ol>:<p>{t('No public scores yet.','Todavía no hay puntuaciones públicas.')}</p>}
      {lastPage>1&&<div className="row"><button className="btn secondary" disabled={listing.page<=1} onClick={()=>void refresh(listing.page-1)}>{t('Previous','Anterior')}</button>
        <span>{listing.page} / {lastPage}</span><button className="btn secondary" disabled={listing.page>=lastPage} onClick={()=>void refresh(listing.page+1)}>{t('Next','Siguiente')}</button></div>}
    </>}
  </section>;
}
