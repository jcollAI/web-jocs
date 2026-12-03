'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Shield, Trophy } from 'lucide-react';
import { GAME_RANKED_ROUNDS, gameRankingMode, type GameRankingRow, type GameQuizFeedback, type GameQuizView, type StandingsMeta } from '@/lib/games/leaderboard';
import { pagePath, say, type Locale } from '@/lib/i18n';
import { PersonalStanding } from './personal-standing';
import { RankedSession } from './connected';
import { formatDuration } from './game-activity';

type Input={action:'start'}|({action:'answer';run:string;round:number}&({choice:number}|{guess:string}|{order:number[]}));
type Listing=StandingsMeta & {status:'loading'|'unavailable'|'ready';rows:GameRankingRow[];rankedRound?:boolean};

export function GameLeaderboard({locale,gameId}:{locale:Locale;gameId:string}){
  const t=(en:string,es:string)=>say(locale,en,es);
  const mode=gameRankingMode(gameId);
  const [listing,setListing]=useState<Listing>({status:'loading',rows:[]});
  const [view,setView]=useState<GameQuizView>();
  const [feedback,setFeedback]=useState<GameQuizFeedback>();
  const [error,setError]=useState<string>();
  const [busy,setBusy]=useState(false);
  const [guess,setGuess]=useState('');
  const [order,setOrder]=useState<number[]>([]);
  const busyRef=useRef(false);
  const resultRef=useRef<HTMLHeadingElement>(null);
  const endpoint='/api/game-ranking';

  const refresh=useCallback(async(signal?:AbortSignal)=>{
    try{
      const response=await fetch(endpoint+'?game='+encodeURIComponent(gameId)+'&page=1',{signal,cache:'no-store'});
      const data=response.ok?await response.json():undefined;
      if(!signal?.aborted)setListing(data&&Array.isArray(data.rankings)?
        {status:'ready',rows:data.rankings,rankedRound:data.playable===true,viewer:data.viewer,sessionUnavailable:data.sessionUnavailable}:{status:'unavailable',rows:[]});
    }catch{if(!signal?.aborted)setListing({status:'unavailable',rows:[]});}
  },[gameId]);

  useEffect(()=>{
    if(!mode)return;
    const controller=new AbortController();
    void Promise.resolve().then(()=>refresh(controller.signal));
    return ()=>controller.abort();
  },[mode,refresh]);

  useEffect(()=>{
    if(view&&!feedback)resultRef.current?.focus({preventScroll:true});
  },[view,feedback]);

  async function send(input:Input){
    if(busyRef.current)return;
    busyRef.current=true;
    setBusy(true);setError(undefined);
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({...input,game:gameId})});
      const data=await response.json();
      if(response.ok){setView(data.view);setFeedback(data.feedback);setGuess('');setOrder([]);if(data.view?.state==='complete')void refresh();}
      else setError(data.error??'unavailable');
    }catch{setError('unavailable');}
    finally{busyRef.current=false;setBusy(false);}
  }

  return <section className="prose-panel game-leaderboard" aria-labelledby="game-ranking-title" id="competitive">
    <h2 id="game-ranking-title"><Trophy size={21} aria-hidden="true"/> {t('Game leaderboard','Clasificación del juego')}</h2>
    {!mode?<p>{t('Public rankings are not available for this game yet. Practice results stay separate.','Este juego todavía no tiene clasificación pública. Los resultados de práctica se guardan por separado.')}</p>:
      <>
        <p>{t('Players appear automatically under an anonymous alias, ordered by best verified score, then total correct answers. Play time is measured by the server, including time between answers.',
          'Los jugadores aparecen automáticamente con un alias anónimo y se ordenan por su mejor puntuación verificada y luego por aciertos totales. El servidor mide el tiempo, incluida la espera entre respuestas.')}</p>
        {listing.status==='loading'?<p role="status">{t('Loading verified scores…','Cargando puntuaciones verificadas…')}</p>:
          listing.status==='unavailable'?<p role="status">{t('Online scores are currently unavailable. You can still practice above.','Las puntuaciones en línea no están disponibles ahora. Puedes seguir practicando arriba.')}</p>:
          <>
            <p>{t('Sign in to enter a verified round. Practice scores do not count in this competitive leaderboard.','Inicia sesión para jugar una ronda verificada. Los resultados de práctica no cuentan en esta clasificación competitiva.')}</p>
            {mode!=='quiz'?listing.rankedRound&&<RankedSession challenge={mode} locale={locale} available onComplete={()=>void refresh()}/>
            :listing.rankedRound&&!view?<button className="btn primary" type="button" disabled={busy} onClick={()=>void send({action:'start'})}>
              <Shield size={16} aria-hidden="true"/>{t('Start today’s verified round','Empezar la ronda verificada de hoy')}
            </button>:null}
            {error&&<p role="status" className="error-text">{error==='signin'?t('Sign in to play a verified round.','Inicia sesión para jugar una ronda verificada.'):
              error==='fast'?t('Wait a moment and try again.','Espera un momento y vuelve a intentarlo.'):
              t('Could not update this attempt. Try again.','No se pudo actualizar este intento. Vuelve a intentarlo.')}
              {error==='signin'&&<> <Link href={pagePath(locale,'account')}>{t('Open account','Abrir cuenta')}</Link></>}
            </p>}
            {view&&(feedback?<div className="exercise">
              <p role="status" className={feedback.correct?'success-text':'error-text'}>{feedback.correct?t('Correct','Correcto'):
                t('Correct answer: ','Respuesta correcta: ')+feedback.correctAnswer[locale]}</p>
              <p>{feedback.explanation[locale]}</p>
              <button className="btn primary" type="button" onClick={()=>setFeedback(undefined)}>
                {view.state==='complete'?t('See result','Ver resultado'):t('Next ranked question','Siguiente pregunta clasificatoria')}
              </button>
            </div>:<div className="exercise">
              <span className="counter">{view.day}{view.state==='playing'&&' · '+(view.round+1)+'/'+GAME_RANKED_ROUNDS}</span>
              <h3 ref={resultRef} tabIndex={-1}>{view.state==='complete'?t('Verified round complete','Ronda verificada completada'):
                view.state==='expired'?t('Attempt expired','Intento caducado'):view.question?.prompt[locale]}</h3>
              {view.state==='complete'?<p>{view.correctAnswers}/{GAME_RANKED_ROUNDS} {t('correct','aciertos')} · {view.correctAnswers*100} pts</p>:
                view.state==='expired'?<p>{t('A new round starts at 00:00 UTC.','La siguiente ronda empieza a las 00:00 UTC.')}</p>:
                view.question?.input==='written'?<form className="form-stack" onSubmit={event=>{
                  event.preventDefault();
                  if(guess.trim())void send({action:'answer',run:view.id,round:view.round,guess});
                }}>
                  <label className="field">{t('Your answer','Tu respuesta')}
                    <input value={guess} onChange={event=>setGuess(event.target.value)} maxLength={90} autoComplete="off"/>
                  </label>
                  <button className="btn primary" type="submit" disabled={busy||!guess.trim()}>{t('Submit answer','Enviar respuesta')}</button>
                </form>:view.question?.input==='order'?<>
                  <ol aria-label={t('Selected order','Orden elegido')}>{order.map(index=>
                    <li key={index}>{view.question?.input==='order'?view.question.entries[index][locale]:''}</li>)}</ol>
                  <div className="options-grid">{view.question.entries.map((entry,index)=><button className="option" key={index}
                    type="button" disabled={busy||order.includes(index)} onClick={()=>setOrder([...order,index])}>{entry[locale]}</button>)}</div>
                  <div className="row">
                    <button className="btn secondary" type="button" disabled={busy||!order.length} onClick={()=>setOrder([])}>{t('Reset order','Borrar orden')}</button>
                    <button className="btn primary" type="button" disabled={busy||order.length!==view.question.entries.length}
                      onClick={()=>void send({action:'answer',run:view.id,round:view.round,order})}>{t('Submit answer','Enviar respuesta')}</button>
                  </div>
                </>:<>
                {view.question?.imageUrl&&<div className="engine-feature">
                  <Image src={view.question.imageUrl} alt={gameId==='flag-master'
                    ? t('Mystery flag','Bandera misteriosa')
                    : t('Mystery country outline','Silueta misteriosa')} width={224} height={126} unoptimized />
                </div>}
                <div className="options-grid">{view.question?.choices.map((choice,index)=>
                  <button className="option" key={index} type="button" disabled={busy}
                    onClick={()=>void send({action:'answer',run:view.id,round:view.round,choice:index})}>{choice[locale]}</button>)}</div></>}
            </div>)}
            <PersonalStanding locale={locale} viewer={listing.viewer} sessionUnavailable={listing.sessionUnavailable}/>
            <h3>{t('World top 50','Top 50 mundial')}</h3>
            {listing.rows.length===0?<p>{t('No public scores yet.','Todavía no hay puntuaciones públicas.')}</p>:
              <ol className="game-ranking-list" aria-label={t('World top 50','Top 50 mundial')}>{listing.rows.map((row)=><li key={row.username} data-viewer={listing.viewer?.alias===row.username ? true : undefined}>
                <span className="game-ranking-position" aria-label={t('Rank','Puesto')+' '+row.place}>{row.place}</span>
                <div><strong className="game-ranking-name">{row.username}</strong>
                  <dl>
                    <div><dt>{t('Best score','Mejor puntuación')}</dt><dd>{row.bestScore.toLocaleString(locale)} pts</dd></div>
                    <div><dt>{t('Games played','Partidas jugadas')}</dt><dd>{row.gamesPlayed.toLocaleString(locale)}</dd></div>
                    <div><dt>{t('Time played','Tiempo jugado')}</dt><dd>{formatDuration(row.durationMs)}</dd></div>
                    <div><dt>{t('Correct answers','Aciertos')}</dt><dd>{row.correctAnswers.toLocaleString(locale)}</dd></div>
                  </dl>
                </div>
              </li>)}</ol>}
          </>}
      </>}
  </section>;
}
