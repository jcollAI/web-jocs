'use client';

import { useEffect,useState } from 'react';
import { Trophy } from 'lucide-react';
import { normalRankEvent } from '@/lib/games/normal-rank';
import type { StandingsMeta } from '@/lib/games/leaderboard';
import { say,type Locale } from '@/lib/i18n';
import { formatDuration } from './game-activity';
import { PersonalStanding } from './personal-standing';

type Ranking={alias:string;place:number;best:number;correct:number|null;games_played:number;duration_ms:number};
type Listing=StandingsMeta & {rankings:Ranking[];unavailable?:boolean};

export function NormalLeaderboard({game,locale}:{game:string;locale:Locale}){
  const t=(en:string,es:string)=>say(locale,en,es);
  const [listing,setListing]=useState<Listing|null>();
  useEffect(()=>{
    let controller:AbortController|undefined;
    async function refresh(){
      controller?.abort();
      const request=controller=new AbortController();
      try{
        const r=await fetch('/api/normal-ranking?'+new URLSearchParams({game}),{cache:'no-store',signal:request.signal});
        const data=r.ok?await r.json():null;
        if(!request.signal.aborted)setListing(data&&Array.isArray(data.rankings)?data:null);
      }catch{if(!request.signal.aborted)setListing(null);}
    }
    function onUpdate(event:Event){if((event as CustomEvent).detail===game)void refresh();}
    const frame=requestAnimationFrame(()=>void refresh());
    window.addEventListener(normalRankEvent,onUpdate);
    return ()=>{cancelAnimationFrame(frame);controller?.abort();window.removeEventListener(normalRankEvent,onUpdate);};
  },[game]);
  return <section className="prose-panel game-leaderboard" id="competitive" aria-labelledby="game-ranking-title">
    <h2 id="game-ranking-title"><Trophy size={21} aria-hidden="true"/> {t('Game leaderboard','Clasificación del juego')}</h2>
    <p>{t('Play the game above on Standard with all topics. Your verified results count automatically when you sign in.',
      'Juega arriba en Normal y con todos los temas. Tus resultados verificados cuentan automáticamente cuando inicias sesión.')}</p>
    {listing===undefined?<p role="status">{t('Loading verified scores…','Cargando puntuaciones verificadas…')}</p>:
      listing===null||listing.unavailable?<p role="status">{t('Online scores are currently unavailable.','Las puntuaciones en línea no están disponibles ahora.')}</p>:<>
        <PersonalStanding locale={locale} viewer={listing.viewer} sessionUnavailable={listing.sessionUnavailable}/>
        <h3>{t('World top 50','Top 50 mundial')}</h3>
        {listing.rankings.length?<ol className="game-ranking-list" role="list" aria-label={t('World top 50','Top 50 mundial')}>{listing.rankings.map(row=>
          <li key={row.alias} data-viewer={listing.viewer?.alias===row.alias?true:undefined}>
            <span className="game-ranking-position" aria-label={t('Rank','Puesto')+' '+row.place}>{row.place}</span>
            <div><strong className="game-ranking-name">{row.alias}</strong><dl>
              <div><dt>{t('Best score','Mejor puntuación')}</dt><dd>{row.best.toLocaleString(locale)} pts</dd></div>
              <div><dt>{t('Games played','Partidas jugadas')}</dt><dd>{row.games_played.toLocaleString(locale)}</dd></div>
              <div><dt>{t('Time played','Tiempo jugado')}</dt><dd>{formatDuration(row.duration_ms)}</dd></div>
              {row.correct!==null&&<div><dt>{game==='snake'?t('Sparks','Chispas'):game==='falling-blocks'?t('Rows cleared','Filas despejadas'):game==='endless-jump'?t('Successful jumps','Saltos completados'):t('Correct answers / hits','Aciertos')}</dt><dd>{row.correct.toLocaleString(locale)}</dd></div>}
            </dl></div>
          </li>)}</ol>:<p>{t('No public scores yet.','Todavía no hay puntuaciones públicas.')}</p>}
      </>}
  </section>;
}
