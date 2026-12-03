'use client';

import { useCallback, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CalendarDays, Clipboard, Download, Pause, Play, RotateCcw, Send, Trophy, X } from 'lucide-react';
import { challenges, gameCover, gamePath, type Engine, type Game } from '@/lib/catalog';
import { pagePath, say, type Locale } from '@/lib/i18n';
import { dayNumber, utcDate } from '@/lib/games/random';
import { quizScopeOptions } from '@/lib/games/quiz-topic-scope';
import { footballScopeLabels,footballScopeDescription } from '@/lib/games/quiz-football-scope';
import { finishGameActivity,startGameActivity } from '@/lib/games/activity-client';
import { addResult, useArcade, visitGame, type Difficulty } from '@/lib/storage';
import { normalRankable,normalRankEvent,maxNormalActions,type NormalAction,type InputValue } from '@/lib/games/normal-rank';
import { normalRequest } from '@/lib/games/normal-rank-client';
import type { RunProps } from './types';

const engines: Record<Engine, React.ComponentType<RunProps>> = {
  quiz: dynamic(()=>import('./knowledge').then((m)=>m.Quiz)),
  written: dynamic(()=>import('./knowledge').then((m)=>m.WrittenGame)),
  compare: dynamic(()=>import('./knowledge').then((m)=>m.CompareGame)),
  order: dynamic(()=>import('./knowledge').then((m)=>m.OrderGame)),
  map: dynamic(()=>import('./knowledge').then((m)=>m.MapGame)),
  'football-grid': dynamic(()=>import('./football-play').then((m)=>m.FootballGrid)),
  lineup: dynamic(()=>import('./football-play').then((m)=>m.StartingLineup)),
  territory: dynamic(()=>import('./football-play').then((m)=>m.TouchlineRivals)),
  radar: dynamic(()=>import('./football-play').then((m)=>m.PlayerRadar)),
  'word-five': dynamic(()=>import('./words').then((m)=>m.WordFive)),
  hangman: dynamic(()=>import('./words').then((m)=>m.Hangman)),
  'word-search': dynamic(()=>import('./words').then((m)=>m.WordSearch)),
  crossword: dynamic(()=>import('./words').then((m)=>m.Crossword)),
  seven: dynamic(()=>import('./words').then((m)=>m.SevenLetters)),
  sudoku: dynamic(()=>import('./logic').then((m)=>m.Sudoku)),
  merge: dynamic(()=>import('./logic').then((m)=>m.Merge)),
  memory: dynamic(()=>import('./logic').then((m)=>m.Memory)),
  puzzle: dynamic(()=>import('./logic').then((m)=>m.SlidingPuzzle)),
  snake: dynamic(()=>import('./arcade').then((m)=>m.SnakeGame)),
  blocks: dynamic(()=>import('./arcade').then((m)=>m.FallingBlocks)),
  reaction: dynamic(()=>import('./arcade').then((m)=>m.Reaction)),
  aim: dynamic(()=>import('./arcade').then((m)=>m.Aim)),
  jump: dynamic(()=>import('./arcade').then((m)=>m.JumpGame)),
};

type Session = { id: string; seed: number; day?: string; endless:boolean; scope?: string; difficulty: Difficulty; started: number; activityToken:Promise<string|null>;rankedRunId?:string;trace:NormalAction[];overflow?:boolean };
type Outcome = { score: number; summary?: string; best: boolean; ranking?:'saving'|'saved'|'failed'|'local' };
const clock=()=>({wall:Date.now(),mono:performance.now()});
export function GameHost({ locale, game }: { locale: Locale; game: Game }) {
  const t = (en: string, es: string) => say(locale,en,es);
  const params = useSearchParams();
  const dailyAvailable=challenges.some((entry)=>entry.gameId===game.id)||game.engine==='territory'||game.engine==='radar';
  const daily=dailyAvailable&&params.get('mode')==='daily';
  const endless=game.id==='football-journey'&&params.get('mode')==='endless';
  const footballScope=['football-journey','guess-the-player','football-higher-lower','player-radar'].includes(game.id);
  const scopes=footballScope?Object.entries(footballScopeLabels).map(([id,label])=>({id,label})):quizScopeOptions(game.id);
  const [filter,setFilter]=useState('all');
  const scopeOption=scopes.find(option=>option.id===filter);
  const [difficulty,setDifficulty]=useState<Difficulty>('standard');
  const [session,setSession]=useState<Session>();
  const [starting,setStarting]=useState(false);
  const startingRef=useRef(false);
  const generation=useRef(0);
  const [outcome,setOutcome]=useState<Outcome>();
  const [paused,setPaused]=useState(false);
  const [shareMessage,setShareMessage]=useState('');
  const [shareText,setShareText]=useState('');
  const startedSession=useRef<Session | undefined>(undefined);
  const activityQueue=useRef<Promise<unknown>>(Promise.resolve());
  const pauseButton=useRef<HTMLButtonElement>(null);
  const pauseStart=useRef(0);
  const pauseTime=useRef(0);
  const state=useArcade();
  const before=state.results.filter((entry)=>entry.game===game.id&&entry.difficulty===(daily?'standard':difficulty));
  const best=state.summary?.records.find((entry)=>entry.game===game.id&&entry.difficulty===(daily?'standard':difficulty))?.best
    ?? (before.length ? Math.max(...before.map((entry)=>entry.score)) : undefined);
  const Engine=engines[game.engine];
  const gameLink=gamePath(locale,game);

  const eligible=!daily&&!endless&&difficulty==='standard'&&(scopeOption?.id??'all')==='all'&&normalRankable(game.id);
  async function start(){
    if(startingRef.current)return;
    const runGeneration=++generation.current;
    startedSession.current=undefined;
    startingRef.current=true;
    setStarting(true);
    const ticket=eligible&&state.signedIn?await normalRequest({action:'start',game:game.id,locale},4000):null;
    startingRef.current=false;
    setStarting(false);
    if(runGeneration!==generation.current)return;
    const rankedRunId=typeof ticket?.id==='string'&&Number.isInteger(ticket.seed)?ticket.id as string:undefined;
    const day=daily?utcDate():undefined;
    const seed=day ? dayNumber(day) : rankedRunId ? ticket.seed as number : crypto.getRandomValues(new Uint32Array(1))[0];
    const activityToken=activityQueue.current.then(()=>startGameActivity(game.id));
    activityQueue.current=activityToken;
    const now=clock();
    const next:Session={
      id: globalThis.crypto.randomUUID?.() ?? seed+'-'+now.wall,
      seed, day, endless, scope:daily?undefined:scopeOption?.id, difficulty:daily ? 'standard' as const : difficulty,
      started:now.mono,activityToken,rankedRunId,trace:[],
    };
    startedSession.current=next;
    pauseTime.current=0;
    pauseStart.current=0;
    setOutcome(undefined);setShareMessage('');setShareText('');setPaused(false);setSession(next);
    visitGame(game.id);
  }
  const record=useCallback((kind:string,value?:InputValue)=>{
    const current=startedSession.current;
    if(!current?.rankedRunId)return;
    if(current.trace.length>=maxNormalActions){current.overflow=true;return;}
    current.trace.push({kind,...(value!==undefined&&{value}),at:Math.max(0,Math.round(clock().mono-current.started-pauseTime.current))});
  },[]);
  const finishRun=useCallback((raw:number,summary?:string,alreadySaved=false)=>{
    const current=startedSession.current;
    if(!current)return;
    startedSession.current=undefined;
    activityQueue.current=current.activityToken.then(async token=>{
      if(token)await finishGameActivity(game.id,token);
    });
    const score=Math.max(0,Math.round(raw));
    const now=clock(),runGeneration=generation.current;
    addResult({id:current.id,game:game.id,score,minutesMs:Math.round(Math.max(0,now.mono-current.started-pauseTime.current)),
      time:now.wall,day:current.day,difficulty:current.difficulty});
    setOutcome({score,summary,best:best===undefined||score>best,
      ranking:alreadySaved?'saved':current.rankedRunId?current.overflow?'failed':'saving':'local'});
    if(alreadySaved)window.dispatchEvent(new CustomEvent(normalRankEvent,{detail:game.id}));
    else if(current.rankedRunId&&!current.overflow){
      const submission={action:'finish',game:game.id,run:current.rankedRunId,trace:current.trace};
      void normalRequest(submission).then(result=>result??normalRequest(submission)).then(result=>{
      if(result?.saved)window.dispatchEvent(new CustomEvent(normalRankEvent,{detail:game.id}));
      if(generation.current===runGeneration)setOutcome(previous=>previous&&({...previous,
        score:result?.saved&&Number.isInteger(result.score)?result.score:previous.score,ranking:result?.saved?'saved':'failed'}));
      });
    }
  },[best,game.id]);
  const finish=useCallback((score:number,summary?:string)=>finishRun(score,summary),[finishRun]);
  const finishVerified=useCallback((score:number,summary?:string)=>finishRun(score,summary,true),[finishRun]);

  function togglePause(){
    if(paused){pauseTime.current+=performance.now()-pauseStart.current;pauseStart.current=0;pauseButton.current?.focus({preventScroll:true});}
    else pauseStart.current=performance.now();
    setPaused(!paused);
  }

  function shareContent(){
    const path=gameLink+(session?.day?'?mode=daily':session?.endless?'?mode=endless':'');
    const url=typeof window==='undefined' ? path : new URL(path,window.location.origin).href;
    return game.title[locale] + (session?.day ? ' · '+session.day : '') + ' · '+(outcome?.score??0)+' pts\n'+url;
  }
  async function share(){
    const text=shareContent();
    try {
      if(navigator.share)await navigator.share({text});
      else if(navigator.clipboard){await navigator.clipboard.writeText(text);setShareMessage(t('Result copied.','Resultado copiado.'));}
      else setShareText(text);
    }catch(error){
      if(error instanceof DOMException&&error.name==='AbortError')return;
      setShareText(text);
    }
  }

  if(!session)return <section className="game-stage game-cover" aria-label={t('Game setup','Preparación de la partida')}>
    <Image src={gameCover(game)} alt="" fill sizes="90vw"/>
    <div className="game-cover-content">
      {daily&&<span className="hero-label"><CalendarDays size={15}/> {t('Daily challenge','Reto diario')}</span>}
      <h2>{daily?t('Play today’s challenge','Juega el reto de hoy'):endless?t('Endless mode','Modo infinito'):t('Ready to play?','¿Todo listo?')}</h2>
      <p>{game.rules[locale]}</p>
      <p>{eligible?state.signedIn?t('Your verified score counts automatically in the world ranking.','Tu puntuación verificada cuenta automáticamente en la clasificación mundial.'):
        t('Sign in before playing to appear in the world ranking. You can play without an account.','Inicia sesión antes de jugar para aparecer en la clasificación mundial. También puedes jugar sin cuenta.'):
        t('This setup is separate from the world ranking. Use Standard and all topics for ranked play.','Esta configuración no cuenta para la clasificación mundial. Usa Normal y todos los temas para competir.')}</p>
      <div className="row game-start-actions">
        {!daily&&game.engine!=='crossword'&&<label className="field">{t('Difficulty','Dificultad')}<select value={difficulty} onChange={(event)=>setDifficulty(event.target.value as Difficulty)}>
          <option value="easy">{t('Easy','Fácil')}</option><option value="standard">{t('Standard','Normal')}</option><option value="hard">{t('Hard','Difícil')}</option>
        </select></label>}
        {!daily&&scopes.length>1&&<label className="field">{footballScope?t('League','Liga'):t('Question filter','Filtro de preguntas')}
          <select value={filter} onChange={(event)=>setFilter(event.target.value)} aria-describedby={footballScope&&filter!=='all'?'scope-help':undefined}>
            {scopes.map(option=><option key={option.id} value={option.id}>{option.label[locale]}</option>)}
          </select></label>}
        <button className="btn primary" type="button" disabled={starting} onClick={()=>void start()}><Play size={16} fill="currentColor"/>{starting?t('Starting…','Iniciando…'):t('Start game','Empezar partida')}</button>
      </div>
      {footballScope&&!daily&&filter!=='all'&&<small id="scope-help">{footballScopeDescription[locale]}</small>}
      {game.id==='football-journey'&&!daily&&<Link href={gameLink+(endless?'':'?mode=endless')} className="text-link">
        {endless?t('Play a short run','Jugar una partida corta'):t('Play endless mode','Jugar en modo infinito')}</Link>}
      {dailyAvailable&&<Link href={gameLink+(daily?'':'?mode=daily')} className="text-link">{daily?t('Practice instead','Jugar en práctica'):t('Play daily mode','Jugar el reto diario')}</Link>}
    </div>
  </section>;

  return <section className="game-stage" aria-label={game.title[locale]}>
    <div className="stage-toolbar">
      <strong>{session.day ? t('Daily','Diario')+' · '+session.day : session.endless ? t('Endless','Infinito') : session.rankedRunId?t('Ranked','Competitiva'):t('Practice','Práctica')}{session.scope&&session.scope!=='all'&&scopeOption?' · '+scopeOption.label[locale]:''}</strong>
      <div className="row stage-actions">
        {!outcome&&!(game.id==='reaction-test'&&session.rankedRunId)&&<button ref={pauseButton} className="btn secondary" type="button" aria-expanded={paused} aria-controls={paused?"game-pause":undefined} onClick={togglePause}>{paused?<Play size={15}/>:<Pause size={15}/>} {paused?t('Resume','Reanudar'):t('Pause','Pausar')}</button>}
        <button className="btn secondary" type="button" disabled={starting} onClick={()=>void start()}><RotateCcw size={15}/>{t('Restart','Reiniciar')}</button>
        <button className="icon-btn" type="button" aria-label={t('Exit game','Salir del juego')} onClick={()=>{generation.current++;startedSession.current=undefined;setSession(undefined);setOutcome(undefined);}}><X size={16}/></button>
      </div>
    </div>
    <div className={paused?"stage-content is-paused":"stage-content"}>
      {outcome ? <div className="results">
        <Trophy size={27} style={{color:'var(--violet)'}}/>
        <h2>{t('Run complete','Partida completa')}</h2>
        <div className="result-number">{outcome.score}</div>
        <p>{outcome.summary ?? t('Points','Puntos')}{outcome.best&&' · '+t('Personal best','Récord personal')}</p>
        {outcome.ranking==='saving'&&<p role="status">{t('Verifying your score…','Verificando tu puntuación…')}</p>}
        {outcome.ranking==='saved'&&<p role="status"><a href="#competitive">{t('Added to the world ranking','Resultado añadido a la clasificación mundial')}</a></p>}
        {outcome.ranking==='failed'&&<p role="status">{t('This score could not be verified and was saved as practice only.','No se pudo verificar esta puntuación y se guardó solo como práctica.')}</p>}
        {outcome.ranking==='local'&&eligible&&state.signedIn&&<p role="status">{t('Ranking connection unavailable. This result was kept as practice.','No se pudo conectar con la clasificación. El resultado se guardó como práctica.')}</p>}
        <div className="row">
          <button className="btn primary" type="button" disabled={starting} onClick={()=>void start()}><RotateCcw size={16}/>{t('Play again','Volver a jugar')}</button>
          {!daily&&scopes.length>1&&<button className="btn secondary" type="button" onClick={()=>{setSession(undefined);setOutcome(undefined);}}>{t('Change filter','Cambiar filtro')}</button>}
          <button className="btn secondary" type="button" onClick={()=>void share()}><Clipboard size={16}/>{t('Share result','Compartir resultado')}</button>
          <button className="btn secondary" type="button" onClick={async()=>{
            const {saveResultCard}=await import('@/lib/share-card');
            if(!await saveResultCard(locale,game.title[locale],outcome.score,session.day))setShareText(shareContent());
          }}><Download size={16}/>{t('Download result card','Descargar tarjeta')}</button>
          <a className="btn secondary" target="_blank" rel="noreferrer" href={'https://wa.me/?text='+encodeURIComponent(shareContent())}><Send size={16}/>WhatsApp</a>
        </div>
        {shareText&&<label className="field">{t('Copy your result','Copia tu resultado')}<textarea readOnly value={shareText}/></label>}
        {shareMessage&&<p role="status">{shareMessage}</p>}
        <Link className="text-link" href={pagePath(locale,'profile')}>{t('See your stats','Ver estadísticas')}</Link>
      </div> : <>
        <div className="engine-container" inert={paused}>
          <Engine key={session.id} locale={locale} game={game} seed={session.seed} day={session.day ? dayNumber(session.day) : undefined} difficulty={session.difficulty} scope={session.scope} endless={session.endless} paused={paused} onFinish={finish} ranked={Boolean(session.rankedRunId)} rankedRunId={session.rankedRunId} record={session.rankedRunId?record:undefined} onFinishVerified={finishVerified}/>
        </div>
        {paused&&<div id="game-pause" className="game-pause" role="group" aria-labelledby="paused-title" onKeyDown={(event)=>{if(event.key==='Escape'){event.preventDefault();togglePause();}}}>
          <div className="pause-panel">
            <Pause size={23} aria-hidden="true"/>
            <h2 id="paused-title">{t('Game paused','Partida en pausa')}</h2>
            <p>{t('Resume when you’re ready.','Reanuda cuando quieras.')}</p>
            <button ref={(button)=>{button?.focus({preventScroll:true});}} className="btn primary" type="button" onClick={togglePause}>
              <Play size={17} aria-hidden="true"/>{t('Resume game','Reanudar partida')}
            </button>
          </div>
        </div>}
      </>}
    </div>
  </section>;
}
