'use client';

import { useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Award, Check, Clock3, Earth, Flame, Gamepad2, Heart, Lightbulb, Play, Sparkles, Trophy, Type, Volleyball, Zap } from 'lucide-react';
import { categories, categoryIds, categoryPath, challenges, games, gameById, gameCover, gamePath, type Category, type Game } from '@/lib/catalog';
import { say, type Locale } from '@/lib/i18n';
import { nextReset, utcDate } from '@/lib/games/random';
import { streaks, toggleFavorite, updateArcade, useArcade } from '@/lib/storage';
import { EmptyState } from './shell';

const icons = { sports: Volleyball, geography: Earth, words: Type, trivia: Lightbulb, logic: Sparkles, arcade: Zap } as const;

export function Favorite({ locale, game, labeled = false }: { locale: Locale; game: Game; labeled?: boolean }) {
  const saved = useArcade().favorites.includes(game.id);
  const label = saved ? say(locale,'Remove from favorites','Quitar de favoritos') : say(locale,'Add to favorites','Añadir a favoritos');
  return <button type="button" className={'favorite ' + (labeled ? 'btn secondary ' : '') + (saved ? 'saved' : '')}
    aria-label={label + ' · ' + game.title[locale]} aria-pressed={saved}
    onClick={() => toggleFavorite(game.id)}>
    <Heart size={17} fill={saved ? 'currentColor' : 'none'}/>{labeled && label}
  </button>;
}

export function GameCard({ locale, game }: { locale: Locale; game: Game }) {
  const Icon = icons[game.category];
  return <article className="game-card">
    <Link href={gamePath(locale, game)}>
      <div className={'game-art art-' + game.art}>
        <Image src={gameCover(game)} alt="" fill sizes="(max-width: 480px) 45vw, (max-width: 940px) 26vw, 17vw" />
        <span className="card-play" aria-hidden="true"><Play size={16} fill="currentColor"/></span>
      </div>
      <div className="game-caption">
        <h3>{game.title[locale]}</h3>
        <span><Icon size={13} aria-hidden="true" />{categories[game.category].title[locale]}</span>
        <p className="game-caption-description">{game.description[locale]}</p>
      </div>
    </Link>
    <Favorite locale={locale} game={game}/>
  </article>;
}

export function GameGrid({ locale, entries, feature = false }: { locale: Locale; entries: readonly Game[]; feature?: boolean }) {
  return <div className={'game-grid' + (feature ? ' featured-grid' : '')}>{entries.map((game) => <GameCard key={game.id} locale={locale} game={game}/>)}</div>;
}

export function CategoryList({ locale, selected }: { locale: Locale; selected?: Category }) {
  return <div className="category-list">{categoryIds.map((id) => {
    const Icon = icons[id];
    const category = categories[id];
    return <Link key={id} href={categoryPath(locale,id)} className="category-chip" aria-current={id === selected ? 'page' : undefined}
      style={{ '--accent': category.color } as React.CSSProperties}>
      <Icon size={16} aria-hidden="true" />{category.title[locale]}
    </Link>;
  })}</div>;
}

function subscribeClock(notify: () => void) {
  const interval = window.setInterval(notify, 1000);
  return () => window.clearInterval(interval);
}
const readClock = () => Math.floor(Date.now() / 1000) * 1000;
const blankClock = () => 0;

export function DailyClock({ locale }: { locale: Locale }) {
  const time = useSyncExternalStore(subscribeClock, readClock, blankClock);
  const remaining = time ? Math.max(0, Math.floor((nextReset(time) - time) / 1000)) : 0;
  const hours = Math.floor(remaining / 3600).toString().padStart(2,'0');
  const minutes = (Math.floor(remaining / 60) % 60).toString().padStart(2,'0');
  const seconds = (remaining % 60).toString().padStart(2,'0');
  const resetTime=time ? new Intl.DateTimeFormat(locale,{hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(nextReset(time)) : undefined;
  return <span className="daily-clock" title={resetTime}><Clock3 size={14} aria-hidden="true"/>
    {say(locale,'Resets in','Se renueva en')} <b>{time ? [hours, minutes, seconds].join(':') : '—:—:—'}</b>
  </span>;
}

export function DailyCards({ locale }: { locale: Locale }) {
  const state = useArcade();
  const time = useSyncExternalStore(subscribeClock, readClock, blankClock);
  const today = time ? utcDate(time) : '';
  const completed = new Set(state.results.filter((entry) => entry.day === today).map((entry) => entry.game));
  const doneToday = challenges.filter((challenge) => completed.has(challenge.gameId)).length;
  return <div className="daily-challenges">
    <div className="daily-progress">
      <label>{state.signedIn?say(locale,'Today on your account','Hoy en tu cuenta'):say(locale,'Today on this device','Hoy en este dispositivo')}
        <progress value={doneToday} max={challenges.length}/>
      </label>
      <span>{doneToday}/{challenges.length} {say(locale,'completed','completados')}</span>
    </div>
    <ul className="daily-grid">{challenges.map((challenge) => {
      const Icon = icons[challenge.icon];
      const game = gameById(challenge.gameId)!;
      const done = completed.has(game.id);
      return <li key={challenge.id}><Link href={gamePath(locale,game) + '?mode=daily'} className="daily-card"
        style={{ '--accent': categories[challenge.icon].color } as React.CSSProperties}>
        <span className="daily-icon" aria-hidden="true"><Icon size={22} /></span>
        <span className="daily-details"><strong>{challenge.title[locale]}</strong><small>{game.title[locale]}</small>
          <span className={done ? 'daily-state is-done' : 'daily-state'}>{done && <Check size={12} aria-hidden="true"/>}
            {done ? say(locale,'Played today','Jugado hoy') : say(locale,'Play challenge','Jugar al reto')}
          </span>
        </span>
        <ArrowRight size={16} className="daily-arrow" aria-hidden="true"/>
      </Link></li>;
    })}</ul>
  </div>;
}

export function Shelf({ locale, shelf, hideEmpty = false }: { locale: Locale; shelf: 'recent'|'favorites'; hideEmpty?: boolean }) {
  const ids = useArcade()[shelf];
  const entries = ids.map(gameById).filter((game): game is Game => Boolean(game));
  const title = shelf === 'recent' ? say(locale,'Continue playing','Sigue jugando') : say(locale,'Favorites','Favoritos');
  if (!entries.length && hideEmpty) return null;
  return <section className="home-section">
    <div className="section-head"><h2>{title}</h2></div>
    {entries.length ? <GameGrid entries={entries.slice(0, shelf === 'recent' ? 6 : games.length)} locale={locale} feature={shelf === 'recent'}/> :
      <EmptyState locale={locale} title={say(locale,'Your favorites are empty','Aún no hay favoritos')} description={say(locale,'Use the heart on any game to save it here.','Pulsa el corazón de un juego para guardarlo aquí.')}/>}
  </section>;
}

export function PersonalStats({ locale }: { locale: Locale }) {
  const state = useArcade();
  const { current, best } = streaks(state.results,undefined,state.summary?.activeDays);
  const t = (en: string, es: string) => say(locale,en,es);
  const records = games.flatMap((game) => {
    const aggregate=state.summary?.records.filter((entry)=>entry.game===game.id);
    if(aggregate)return aggregate.length?[{game,best:Math.max(...aggregate.map((entry)=>entry.best)),played:aggregate.reduce((sum,entry)=>sum+entry.runs,0)}]:[];
    const results = state.results.filter((entry) => entry.game === game.id);
    return results.length ? [{ game, best: Math.max(...results.map((entry) => entry.score)), played: results.length }] : [];
  });
  const runs=state.summary?.records.reduce((sum,entry)=>sum+entry.runs,0)??state.results.length;
  const minutes = Math.round((state.summary?.minutesMs??state.results.reduce((total, entry) => total + entry.minutesMs, 0)) / 60000);
  const xp=runs*20+(state.summary?.activeDays.length??new Set(state.results.flatMap((entry)=>entry.day?[entry.day]:[])).size)*30;
  const level=1+Math.floor(Math.sqrt(xp/100));
  const medals=[
    {label:t('First finish','Primera partida'),earned:runs>=1},
    {label:t('Three-day streak','Racha de tres días'),earned:best>=3},
    {label:t('Arcade explorer','Explorador del arcade'),earned:new Set(records.map(({game})=>game.category)).size>=4},
  ];
  const date=new Intl.DateTimeFormat(locale,{dateStyle:'medium'});
  return <>
    {state.signedIn&&<p className="muted" role="status">{state.sync==='saved'?t('Practice progress is saved to your account.','El progreso de práctica se guarda en tu cuenta.'):
      state.sync==='saving'?t('Saving practice progress…','Guardando el progreso de práctica…'):
      t('Could not save your latest progress. Keep this tab open; we’ll retry.','No se pudo guardar el último progreso. Mantén esta pestaña abierta; se reintentará.')}</p>}
    <div className="stat-grid">
      {[[t('Games played','Juegos jugados'), new Set([...state.recent,...state.visited,...state.results.map((row)=>row.game)]).size, Gamepad2], [t('Runs completed','Partidas completadas'), runs, Trophy],
        [t('Daily streak','Racha diaria'), current, Flame], [t('Best streak','Mejor racha'), best, Zap], [t('Minutes played','Minutos jugados'), minutes, Clock3], [t('Level','Nivel'),level,Award], ['XP',xp,Sparkles]]
        .map(([label, value, Icon]) => {
          const Symbol = Icon as typeof Flame;
          return <div key={label as string} className="stat"><Symbol size={20}/><strong>{value as number}</strong><span>{label as string}</span></div>;
        })}
    </div>
    <h2 className="subheading">{t('Personal bests','Récords personales')}</h2>
    {records.length ? <div className="record-list">{records.map(({ game, best, played }) => <Link key={game.id} href={gamePath(locale,game)}>
      <span>{game.title[locale]}<small>{played} {t('runs','partidas')}</small></span><strong>{best} {t('pts','pts')}</strong>
    </Link>)}</div> : <p className="muted">{t('Complete a run to set a personal best.','Termina una partida para registrar tu récord.')}</p>}
    {medals.some((medal)=>medal.earned)&&<div className="prose-panel"><h2>{t('Achievements','Logros')}</h2>
      <div className="row">{medals.filter((medal)=>medal.earned).map((medal)=><span className="tag" key={medal.label}><Award size={14} style={{display:'inline'}}/> {medal.label}</span>)}</div>
    </div>}
    {state.results.length>0&&<section className="home-section"><h2 className="subheading">{t('Recent results','Resultados recientes')}</h2>
      <div className="record-list">{state.results.slice(0,15).map((result)=>{
        const game=gameById(result.game);
        return game?<Link key={result.id} href={gamePath(locale,game)}><span>{game.title[locale]}<small>{date.format(result.time)}{result.day&&' · '+t('Daily','Diario')}</small></span><strong>{result.score} pts</strong></Link>:null;
      })}</div>
    </section>}
    <Shelf locale={locale} shelf="favorites" hideEmpty />
  </>;
}

export function Preferences({ locale }: { locale: Locale }) {
  const state = useArcade();
  const t = (en: string, es: string) => say(locale,en,es);
  const [analyticsDraft,setAnalytics]=useState<boolean>();
  const [advertisingDraft,setAdvertising]=useState<boolean>();
  const analytics=analyticsDraft??state.consent?.analytics??false;
  const advertising=advertisingDraft??state.consent?.advertising??false;
  return <>
    <section className="prose-panel"><h2>{t('Appearance','Apariencia')}</h2>
      <div className="row">{(['dark','light'] as const).map((theme) => <button key={theme} type="button" className={'btn ' + (theme === state.theme ? 'primary' : 'secondary')} aria-pressed={state.theme === theme}
        onClick={() => updateArcade((previous) => ({ ...previous, theme }))}>{theme === 'dark' ? t('Dark','Oscuro') : t('Light','Claro')}</button>)}</div>
    </section>
    <section className="prose-panel" id="consent"><h2>{t('Privacy preferences','Preferencias de privacidad')}</h2>
      <p>{t('This preview stores your game history and settings on this device. Advertising and analytics are disabled.','Esta vista previa guarda tu historial y tus ajustes en el dispositivo. La publicidad y la analítica están desactivadas.')}</p>
      <div className="row"><label className="confirm-line"><input type="checkbox" checked={analytics} onChange={(event)=>setAnalytics(event.target.checked)}/>{t('Analytics preference','Preferencia de analítica')}</label>
        <label className="confirm-line"><input type="checkbox" checked={advertising} onChange={(event)=>setAdvertising(event.target.checked)}/>{t('Advertising preference','Preferencia de publicidad')}</label></div>
      <div className="row" style={{marginTop:12}}>
        <button className="btn secondary" type="button" onClick={() => {
          setAnalytics(false);setAdvertising(false);
          updateArcade((previous) => ({ ...previous, consent: { analytics: false, advertising: false } }));
        }}>{t('Reject optional storage','Rechazar almacenamiento opcional')}</button>
        <button className="btn primary" type="button" onClick={() => updateArcade((previous) => ({ ...previous, consent: { analytics, advertising } }))}>{t('Save preferences','Guardar preferencias')}</button>
      </div>
      {state.consent && <p role="status" style={{marginTop:10}}>{t('Preferences saved on this device.','Preferencias guardadas en este dispositivo.')}</p>}
    </section>
    <section id="install" className="prose-panel"><h2>{t('Install the arcade','Instalar el arcade')}</h2>
      <p>{t('In Chrome or Edge, open the browser menu and choose Install app if available. On iOS, open Safari’s Share menu and choose Add to Home Screen.','En Chrome o Edge, elige Instalar aplicación en el menú si está disponible. En iOS, abre Compartir en Safari y pulsa Añadir a pantalla de inicio.')}</p>
    </section>
  </>;
}
