import { Suspense } from "react";
import PreviewCatalog from "@/components/preview-catalog";
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight } from 'lucide-react';
import { brand } from '@/lib/brand';
import { categoryIds, categories, categoryPath, gameById, gamePath, games } from '@/lib/catalog';
import { pagePath, isLocale, locales, say, sectionFromPath, type Locale, type Section } from '@/lib/i18n';
import { seo } from '@/lib/seo';
import { CategoryList, DailyCards, DailyClock, GameGrid, PersonalStats, Preferences, Shelf } from '@/components/catalog-ui';
import { EmptyState } from '@/components/shell';

type Props={params:Promise<{locale:string;section:string}>};
const sections:Section[]=['games','categories','daily','rankings','favorites','profile','settings','about','privacy','cookies','terms','guides','contact','account','duels'];
export const dynamicParams=false;
export const generateStaticParams=()=>locales.flatMap((locale)=>sections.map((section)=>({locale,section:pagePath(locale,section).split('/')[2]})));
const title=(key:Section,locale:Locale)=>({
  games:['All games','Todos los juegos'], categories:['Categories','Categorías'], daily:['Daily challenges','Retos diarios'],
  rankings:['Leaderboards','Clasificaciones'], favorites:['Favorites','Favoritos'], profile:['My profile','Mi perfil'],
  settings:['Settings','Ajustes'], about:['About '+brand.name,'Sobre '+brand.name], privacy:['Privacy','Privacidad'],
  cookies:['Cookies and local storage','Cookies y almacenamiento local'], terms:['Preview terms','Condiciones de la vista previa'],
  guides:['Game guides','Guías de juego'], contact:['Send feedback','Enviar comentarios'],
  account:['Account','Cuenta'], admin:['Moderation','Moderación'], duels:['Private duels','Duelos privados'],
}[key][locale==='en'?0:1]);
export async function generateMetadata({params}:Props) {
  const {locale,section}=await params;
  if(!isLocale(locale))return {};
  const key=sectionFromPath(locale,section);
  if(!key)return {};
  const data=seo(locale,title(key,locale),brand.description[locale],(lang)=>pagePath(lang,key));
  return ['account','admin','settings','profile','favorites','rankings','contact','terms','privacy','cookies','duels'].includes(key)?
    {...data,robots:{index:false,follow:false}}:data;
}
export default async function SectionPage({params}:Props){
  const {locale,section}=await params;
  if(!isLocale(locale))notFound();
  const key=sectionFromPath(locale,section);
  if(!key)notFound();
  const t=(en:string,es:string)=>say(locale,en,es);
  const name=title(key,locale);
  function intro(description?:string){
    return <div className="page-intro"><h1>{name}</h1>{description&&<p>{description}</p>}</div>;
  }

  if(key==='games')return <>{intro(t('Explore the arcade and play for free.','Explora el arcade y juega gratis.'))}
    <CategoryList locale={locale}/><section className="home-section">
      <Suspense fallback={<GameGrid locale={locale} entries={games}/>}><PreviewCatalog locale={locale}/></Suspense>
    </section></>;
  if(key==='categories')return <>{intro(t('Find a game by what you enjoy.','Encuentra un juego por temática.'))}<CategoryList locale={locale}/>
    {categoryIds.map((id)=><section className="home-section" key={id}><div className="section-head"><h2>{categories[id].title[locale]}</h2>
      <Link className="text-link" href={categoryPath(locale,id)}>{t('Explore category','Explorar categoría')}<ArrowRight size={15}/></Link></div>
      <GameGrid locale={locale} entries={games.filter((game)=>game.category===id)}/></section>)}</>;
  if(key==='daily')return <>{intro(t('Five daily challenges, refreshed at 00:00 UTC.','Cinco retos diarios que se renuevan a las 00:00 UTC.'))}
    <DailyClock locale={locale}/><section className="home-section"><DailyCards locale={locale}/></section></>;
  if(key==='favorites')return <>{intro(t('Saved on this device.','Guardados en este dispositivo.'))}<Shelf locale={locale} shelf="favorites"/></>;
  if(key==='settings')return <>{intro()}<Preferences locale={locale}/></>;
  if(key==='profile')return <>{intro(t('Your practice stats on this device.','Tus estadísticas de práctica en este dispositivo.'))}<PersonalStats locale={locale}/></>;
  if(['account','rankings','duels','contact'].includes(key))return <>{intro()}
    <EmptyState locale={locale} title={t('Guest preview','Vista previa para invitados')}
      description={t('This preview includes the complete practice catalog. Accounts, competition and feedback are tested in the connected development environment.',
        'Esta vista previa incluye todo el catálogo de práctica. Las cuentas, la competición y los comentarios se prueban en el entorno de desarrollo conectado.')}/></>;
  if(key==='guides'){
    const sudoku=gameById('sudoku')!, geography=gameById('country-shape')!, words=gameById('daily-word')!;
    return <>{intro(t('Three ways to get more out of a short run.','Tres técnicas para sacar más partido a una partida rápida.'))}
      <article className="prose-panel"><h2>{t('Sudoku: find the only possible cell','Sudoku: encuentra la única casilla posible')}</h2>
        <p>{t('Pick a number that appears in two of the three boxes across a band. Its rows are ruled out in the third box. Check the remaining row against the columns. If only one cell can accept it, fill that cell and scan the same band again.','Elige un número presente en dos de los tres bloques de una banda. Esas filas quedan descartadas en el tercer bloque. Comprueba la fila restante y sus columnas. Si hay una sola casilla posible, rellénala y vuelve a revisar la banda.')}</p>
        <Link href={gamePath(locale,sudoku)}>{sudoku.title[locale]}</Link></article>
      <article className="prose-panel"><h2>{t('Country outlines: begin with the coast','Siluetas de países: empieza por la costa')}</h2>
        <p>{t('Look for a long narrow coastline, a large peninsula or an abrupt change in direction. Compare those features before using a familiar landmark. Small islands may disappear at this map scale.','Busca una costa larga y estrecha, una península grande o un cambio brusco de dirección. Compara esos rasgos antes de buscar un punto conocido. Las islas pequeñas pueden desaparecer a esta escala.')}</p>
        <Link href={gamePath(locale,geography)}>{geography.title[locale]}</Link></article>
      <article className="prose-panel"><h2>{t('Five-letter puzzles: test different letters early','Palabras de cinco letras: prueba letras distintas al inicio')}</h2>
        <p>{t('Open with a word containing several different vowels and common consonants. If you get a circle, move that letter to another slot on your next guess. When a guess contains two copies of a letter, an unmarked copy helps you estimate how many are in the answer.','Abre con una palabra que tenga varias vocales distintas y consonantes comunes. Si aparece un círculo, mueve esa letra en el siguiente intento. Cuando escribas una letra dos veces y una quede sin marcar, tendrás una pista sobre cuántas copias hay en la respuesta.')}</p>
        <Link href={gamePath(locale,words)}>{words.title[locale]}</Link></article>
    </>;
  }
  const copy:Partial<Record<Section,[string,string]>>={
    about:['Kivorra is a browser arcade with original short games and daily challenges. It covers football, geography, words, trivia, logic and arcade skills. The featured games are selected by the project team.',
      'Kivorra es un arcade de navegador con juegos cortos originales y retos diarios. Incluye fútbol, geografía, palabras, cultura general, lógica y habilidad. El equipo del proyecto selecciona los juegos destacados.'],
    privacy:['Guest favorites, color preference and practice records are stored in your browser. If accounts are enabled, Supabase processes emails and session data. Optional public rankings show a username, avatar and verified score. This preview uses no advertising or analytics tags.',
      'Los favoritos, el tema y los récords de invitado se guardan en tu navegador. Si las cuentas están habilitadas, Supabase trata el correo y los datos de sesión. Las clasificaciones públicas opcionales muestran nombre, avatar y puntuación verificada. Esta vista previa no usa etiquetas publicitarias ni analíticas.'],
    cookies:['The preview uses browser storage for game progress and preferences. Signed-in accounts use essential session cookies. You can change local privacy preferences in Settings.',
      'La vista previa usa almacenamiento del navegador para las partidas y preferencias. Las cuentas usan cookies de sesión esenciales. Puedes cambiar tus preferencias de privacidad en Ajustes.'],
    terms:['This preview is for testing free browser games. Use a nickname without personal information on public rankings. The content and scores can change as the platform is tested.',
      'Esta vista previa sirve para probar juegos gratuitos de navegador. En las clasificaciones públicas, utiliza un apodo sin información personal. El contenido y las puntuaciones pueden cambiar durante las pruebas.'],
  };
  const about=copy[key];
  return <>{intro()}<section className="prose-panel"><p>{about?t(...about):brand.description[locale]}</p>
    <Link className="btn secondary" href={key==='cookies'||key==='privacy'?pagePath(locale,'settings')+'#consent':pagePath(locale,'games')}>
      {key==='cookies'||key==='privacy'?t('Privacy preferences','Preferencias de privacidad'):t('Explore games','Explorar juegos')}</Link>
  </section></>;
}