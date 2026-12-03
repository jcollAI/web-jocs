import { Suspense } from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronRight } from 'lucide-react';
import { categories, categoryIds, categoryPath, gameBySlug, gameCover, gamePath, games } from '@/lib/catalog';
import { isLocale, locales, pagePath, say, sectionFromPath } from '@/lib/i18n';
import { seo } from '@/lib/seo';
import { brand, indexable, productionOrigin } from '@/lib/brand';
import { CategoryList, Favorite, GameGrid } from '@/components/catalog-ui';
import { GameHost } from '@/components/games/host';
import { GameLeaderboard } from '@/components/game-leaderboard';
import { GameActivity } from '@/components/game-activity';
import { RankedPlay } from '@/components/ranked-play';
import { hasRankedPlay } from '@/lib/games/ranked-play';
import { gameRankingMode } from '@/lib/games/leaderboard';

type Props = { params: Promise<{ locale: string; section: string; slug: string }> };
export function generateStaticParams() {
  return locales.flatMap((locale)=>[
    ...games.map((game)=>({locale,section:pagePath(locale,'games').split('/')[2],slug:game.slug[locale]})),
    ...categoryIds.map((id)=>({locale,section:pagePath(locale,'categories').split('/')[2],slug:categories[id].slug[locale]})),
  ]);
}

export async function generateMetadata({ params }: Props) {
  const {locale,section,slug}=await params;
  if(!isLocale(locale))return {};
  const game=sectionFromPath(locale,section)==='games'?gameBySlug(locale,slug):undefined;
  if(game)return seo(locale,game.title[locale]+' · '+say(locale,'Free online game','Juego gratis online'),game.description[locale],(lang)=>gamePath(lang,game),'covers/'+game.id);
  const id=sectionFromPath(locale,section)==='categories'?categoryIds.find((key)=>categories[key].slug[locale]===slug):undefined;
  if(id){
    const category=categories[id];
    return seo(locale,category.title[locale],say(locale,'Play free browser games in this category.','Juega gratis en el navegador en esta categoría.'),(lang)=>categoryPath(lang,id),category.art);
  }
  return {};
}

export default async function Detail({ params }: Props) {
  const { locale,section,slug }=await params;
  if(!isLocale(locale))notFound();
  const key=sectionFromPath(locale,section);
  const t=(en:string,es:string)=>say(locale,en,es);
  if(key==='categories'){
    const id=categoryIds.find((category)=>categories[category].slug[locale]===slug);
    if(!id)notFound();
    return <>
      <nav className="breadcrumbs" aria-label={t('Breadcrumb','Ruta de navegación')}><Link href={pagePath(locale,'categories')}>{t('Categories','Categorías')}</Link><ChevronRight size={13}/><span>{categories[id].title[locale]}</span></nav>
      <div className="page-intro"><h1>{categories[id].title[locale]}</h1><p>{t('Pick a game to play in your browser.','Elige un juego para jugar en el navegador.')}</p></div>
      <CategoryList locale={locale} selected={id}/>
      <section className="home-section"><GameGrid locale={locale} entries={games.filter((game)=>game.category===id)}/></section>
    </>;
  }
  const game=key==='games'?gameBySlug(locale,slug):undefined;
  if(!game)notFound();
  const related=games.filter((entry)=>entry.category===game.category&&entry.id!==game.id);
  const breadcrumbs=[
    {name:t('Home','Inicio'),path:pagePath(locale)},
    {name:t('All games','Todos los juegos'),path:pagePath(locale,'games')},
    {name:categories[game.category].title[locale],path:categoryPath(locale,game.category)},
    {name:game.title[locale],path:gamePath(locale,game)},
  ];
  const schema=indexable?{
    '@context':'https://schema.org',
    '@graph':[
      {'@type':'BreadcrumbList',itemListElement:breadcrumbs.map((crumb,i)=>({'@type':'ListItem',position:i+1,name:crumb.name,item:productionOrigin+crumb.path}))},
      {'@type':'VideoGame',name:game.title[locale],description:game.description[locale],url:productionOrigin+gamePath(locale,game),
        image:productionOrigin+gameCover(game),inLanguage:locale,gamePlatform:'Web Browser',isAccessibleForFree:true,publisher:{'@type':'Organization',name:brand.name}},
    ],
  }:undefined;
  return <>
    {schema&&<script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(schema).replace(/</g,'\\u003c')}}/>}
    <nav className="breadcrumbs" aria-label={t('Breadcrumb','Ruta de navegación')}>{breadcrumbs.slice(0,-1).map((crumb)=><span className="row" key={crumb.path}><Link href={crumb.path}>{crumb.name}</Link><ChevronRight size={13}/></span>)}<span>{game.title[locale]}</span></nav>
    <div className="game-page-head"><div className="page-intro"><h1>{game.title[locale]}</h1><p>{game.description[locale]}</p>{(hasRankedPlay(game.id)||gameRankingMode(game.id))&&<a href="#competitive" className="btn secondary">{t('Competitive ranking','Clasificación competitiva')}</a>}</div><Favorite game={game} locale={locale} labeled/></div>
    <Suspense fallback={<p className="prose-panel">{t('Loading game…','Cargando juego…')}</p>}><GameHost locale={locale} game={game}/></Suspense>
    <section className="prose-panel"><h2>{t('How to play','Cómo jugar')}</h2><p>{game.rules[locale]}</p>
      <p>{t('Complete a run to record a personal best. Practice scores are saved on this device.','Termina una partida para registrar tu récord personal. Las puntuaciones de práctica se guardan en este dispositivo.')}</p>
      <Link href={pagePath(locale,'contact')+'?game='+game.id}>{t('Report a game issue','Informar de un problema')}</Link>
    </section>
    {gameRankingMode(game.id)&&<GameLeaderboard key={game.id} locale={locale} gameId={game.id}/>}
    {hasRankedPlay(game.id)&&<RankedPlay key={game.id} locale={locale} game={game.id}/>}
    <GameActivity key={'activity-'+game.id} locale={locale} gameId={game.id} secondary={Boolean(gameRankingMode(game.id))||hasRankedPlay(game.id)}/>
    <section className="home-section"><div className="section-head"><h2>{t('Related games','Juegos relacionados')}</h2></div><GameGrid entries={related} locale={locale}/></section>
  </>;
}
