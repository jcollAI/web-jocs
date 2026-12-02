'use client';

import { useCallback,useEffect,useRef,useState } from 'react';
import { Trophy } from 'lucide-react';
import { gameActivityEvent } from '@/lib/games/activity-client';
import { GAME_LEADERBOARD_LIMIT } from '@/lib/games/leaderboard';
import { say,type Locale } from '@/lib/i18n';

type Row={username:string;place:number;durationMs:number;gamesPlayed:number};
type Listing={rankings:Row[];page:number;total:number};

export function GameActivity({locale,gameId,secondary=false}:{locale:Locale;gameId:string;secondary?:boolean}){
  const t=(en:string,es:string)=>say(locale,en,es);
  const [state,setState]=useState<Listing|null>();
  const [busy,setBusy]=useState(false);
  const [enabled,setEnabled]=useState(!secondary);
  const job=useRef<AbortController|null>(null);
  const page=state?.page??1;
  const last=Math.max(1,Math.ceil((state?.total??0)/GAME_LEADERBOARD_LIMIT));
  const refresh=useCallback(async(pageNumber:number)=>{
    job.current?.abort();
    const controller=new AbortController();
    job.current=controller;setBusy(true);
    try {
      const response=await fetch('/api/game-activity?'+new URLSearchParams({game:gameId,page:String(pageNumber)}),{signal:controller.signal,cache:'no-store'});
      const data=response.ok?await response.json():null;
      if(!controller.signal.aborted)setState(Array.isArray(data?.rankings)?data as Listing:null);
    }catch{if(!controller.signal.aborted)setState(null);}
    finally{if(!controller.signal.aborted)setBusy(false);}
  },[gameId]);

  useEffect(()=>{
    if(!enabled)return;
    const updated=(event:Event)=>{
      if((event as CustomEvent).detail===gameId)void refresh(1);
    };
    void Promise.resolve().then(()=>refresh(1));
    window.addEventListener(gameActivityEvent,updated);
    return ()=>{window.removeEventListener(gameActivityEvent,updated);job.current?.abort();};
  },[enabled,gameId,refresh]);

  const body=<>
    <p>{t('Signed-in players appear automatically under an anonymous alias. This board ranks recorded games, not scores. Session time includes pauses.',
      'Los jugadores con cuenta aparecen automáticamente con un alias anónimo. La tabla ordena por partidas registradas, no por puntuación. El tiempo de sesión incluye las pausas.')}</p>
    {state===undefined?<p role="status">{t('Loading participation…','Cargando participación…')}</p>:
      state===null?<p>{t('Participation is not available now. You can still play.','La participación no está disponible ahora. Puedes seguir jugando.')}</p>:
      state.rankings.length===0?<p>{t('No recorded games yet.','Todavía no hay partidas registradas.')}</p>:
      <><ol className="game-ranking-list" start={(page-1)*GAME_LEADERBOARD_LIMIT+1} aria-busy={busy}>
        {state.rankings.map(row=><li key={row.username}>
          <span className="game-ranking-position" aria-label={t('Rank','Puesto')+' '+row.place}>{row.place}</span>
          <div><strong className="game-ranking-name">{row.username}</strong><dl>
            <div><dt>{t('Recorded games','Partidas registradas')}</dt><dd>{row.gamesPlayed.toLocaleString(locale)}</dd></div>
            <div><dt>{t('Session time','Tiempo de sesión')}</dt><dd>{formatDuration(row.durationMs)}</dd></div>
          </dl></div>
        </li>)}
      </ol>
      <div className="row game-ranking-pagination" aria-label={t('Leaderboard pages','Páginas de la clasificación')}>
        <button className="btn secondary" type="button" disabled={busy||page===1}
          onClick={()=>void refresh(page-1)}>{t('Previous','Anterior')}</button>
        <span>{t('Page','Página')} {page}/{last} · {state.total.toLocaleString(locale)} {t('players','jugadores')}</span>
        <button className="btn secondary" type="button" disabled={busy||page>=last}
          onClick={()=>void refresh(page+1)}>{t('Next','Siguiente')}</button>
      </div></>}
  </>;
  if(secondary)return <details className="prose-panel game-leaderboard" onToggle={event=>{
    if(event.currentTarget.open)setEnabled(true);
  }}>
    <summary>{t('Participation leaderboard','Clasificación de participación')}</summary>
    {enabled&&body}
  </details>;
  return <section className="prose-panel game-leaderboard" aria-labelledby="activity-ranking-title">
    <h2 id="activity-ranking-title"><Trophy size={21} aria-hidden="true"/> {t('Game leaderboard','Clasificación del juego')}</h2>
    {body}
    <p>{t('Verified scores are not available for this game yet.','La puntuación verificada todavía no está disponible en este juego.')}</p>
  </section>;
}

export function formatDuration(milliseconds:number){
  const seconds=Math.floor(milliseconds/1000);
  if(!seconds)return '< 1 s';
  const hours=Math.floor(seconds/3600),mins=Math.floor(seconds/60)%60,secs=seconds%60;
  return hours>0?`${hours} h ${mins} min`:mins>0?`${mins} min ${secs} s`:`${secs} s`;
}
