import { notFound } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Flame, Gamepad2, Play, Sparkles } from 'lucide-react';
import { brand } from '@/lib/brand';
import { featuredIds, gameById, gamePath, games, challenges } from '@/lib/catalog';
import { isLocale, locales, pagePath, say } from '@/lib/i18n';
import { seo } from '@/lib/seo';
import { CategoryList, DailyCards, DailyClock, GameGrid, Shelf } from '@/components/catalog-ui';

export const generateStaticParams = () => locales.map((locale) => ({ locale }));
type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return seo(locale, say(locale,'Free browser games & daily challenges','Juegos gratis y retos diarios'), brand.description[locale], pagePath);
}

export default async function Home({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = (en: string, es: string) => say(locale,en,es);
  const highlight = challenges[0];
  const featured = featuredIds.map((id) => gameById(id)!);
  return <>
    <div className="welcome"><h1>{t('The daily arcade.','Tu arcade diario.')}</h1>
      <p>{t('Play free games and take on a new challenge every day.','Juega gratis y ponte a prueba con un reto nuevo cada día.')}</p>
    </div>
    <section className="hero" aria-labelledby="hero-title">
      <Image
        src="/art/hero.webp"
        alt=""
        fill
        loading="eager"
        fetchPriority="high"
        sizes="(max-width: 760px) 100vw, 83vw"
        className="hero-art"
      />
      <div className="hero-shade"/>
      <div className="hero-content">
        <span className="hero-label"><Flame size={15} fill="currentColor"/>{t('Daily challenge','Reto diario')}</span>
        <h2 id="hero-title">{highlight.title[locale]}</h2>
        <p>{t('A new set of flags awaits. How many can you identify?','Te espera una nueva tanda de banderas. ¿Cuántas puedes identificar?')}</p>
        <div className="hero-cta"><Link className="btn primary" href={gamePath(locale,gameById(highlight.gameId)!) + '?mode=daily'}><Play size={16} fill="currentColor"/>{t('Play the challenge','Jugar el reto')}</Link><DailyClock locale={locale}/></div>
      </div>
    </section>
    <section className="home-section">
      <div className="section-head"><div><h2><Sparkles size={23} aria-hidden="true"/>{t('Featured games','Juegos destacados')}</h2><p>{t('Handpicked by the ','Selección del equipo de ')+brand.name+t(' team','')}</p></div>
        <Link className="text-link" href={pagePath(locale,'games')}>{t('View all games','Ver todos los juegos')}<ArrowRight size={17}/></Link>
      </div>
      <GameGrid entries={featured} locale={locale} feature/>
    </section>
    <Shelf locale={locale} shelf="recent" hideEmpty/>
    <section className="home-section categories-strip"><div className="section-head"><h2><Gamepad2 size={23} aria-hidden="true"/>{t('Explore by category','Explora por categoría')}</h2></div><CategoryList locale={locale}/></section>
    <section className="home-section"><div className="section-head"><h2><Flame size={22} aria-hidden="true"/>{t('Daily challenges','Retos diarios')}</h2>
      <Link className="text-link" href={pagePath(locale,'daily')}>{t('All challenges','Todos los retos')}<ArrowRight size={17}/></Link></div>
      <DailyCards locale={locale}/>
    </section>
    <section className="home-section"><div className="section-head"><h2>{t('New in the arcade','Novedades')}</h2></div>
      <GameGrid locale={locale} entries={games.slice(-6)} feature/>
    </section>
    <Shelf locale={locale} shelf="favorites" hideEmpty/>
    <section className="about-box"><h2>{t('Find your next favorite.','Encuentra tu próximo favorito.')}</h2><p>{t('Spend a few minutes with a puzzle, a geography challenge, or an arcade run. You can play immediately and keep favorites and personal bests on this device.','Dedica unos minutos a un puzle, un reto de geografía o una partida arcade. Juega al instante y guarda tus favoritos y récords en este dispositivo.')}</p><Link className="text-link" href={pagePath(locale,'profile')}>{t('Your profile','Tu perfil')}<ArrowRight size={17}/></Link></section>
  </>;
}
