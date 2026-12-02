import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowRight, LockKeyhole, ShieldCheck, Trophy } from 'lucide-react';
import { brand } from '@/lib/brand';
import { categoryIds, categories, categoryPath, gameById, gamePath, games } from '@/lib/catalog';
import { pagePath, isLocale, say, sectionFromPath, type Locale, type Section } from '@/lib/i18n';
import { normalize, utcDate } from '@/lib/games/random';
import { seo } from '@/lib/seo';
import { authConfigured,currentUser } from '@/lib/server/auth';
import { db,playerQueries,privilegedConfigured } from '@/lib/server/db';
import { signOut } from '@/lib/server/account-actions';
import { moderateReport } from '@/lib/server/moderation';
import { periodStart, rankedChallenges, rankPeriods, type RankPeriod, type RankedChallenge } from '@/lib/server/ranked';
import { CategoryList, DailyCards, DailyClock, GameGrid, PersonalStats, Preferences, Shelf } from '@/components/catalog-ui';
import { AccountData, AccountForm, Feedback, ProfileForm, RankedSession } from '@/components/connected';
import { EmptyState } from '@/components/shell';
import { Duels } from '@/components/duels';

type Props={params:Promise<{locale:string;section:string}>,searchParams:Promise<Record<string,string|string[]|undefined>>};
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
const str=(value:string|string[]|undefined)=>typeof value==='string'?value:undefined;
const calendar=(locale:Locale,value:string)=>new Intl.DateTimeFormat(locale,{dateStyle:'medium',timeZone:'UTC'}).format(new Date(value));

export default async function SectionPage({params,searchParams}:Props){
  const {locale,section}=await params;
  if(!isLocale(locale))notFound();
  const key=sectionFromPath(locale,section);
  if(!key)notFound();
  const query=await searchParams;
  const t=(en:string,es:string)=>say(locale,en,es);
  const name=title(key,locale);
  function intro(description?:string){
    return <div className="page-intro"><h1>{name}</h1>{description&&<p>{description}</p>}</div>;
  }

  if(key==='games'){
    const search=str(query.q)?.slice(0,80)??'';
    const needle=normalize(search);
    const subset=needle?games.filter((game)=>normalize(
      [game.title[locale],game.slug[locale],game.description[locale],categories[game.category].title[locale]].join(' ')).includes(needle)):games;
    return <>{intro(needle?t('Search results for “','Resultados para «')+search+t('”','»'):t('Explore the arcade and play for free.','Explora el arcade y juega gratis.'))}
      <CategoryList locale={locale}/>
      <section className="home-section">{subset.length?<GameGrid locale={locale} entries={subset}/>:
        <EmptyState locale={locale} title={t('No matches','Sin resultados')} description={t('Try a game title or a category name.','Busca por el título del juego o por categoría.')}/>}</section></>;
  }
  if(key==='categories')return <>{intro(t('Find a game by what you enjoy.','Encuentra un juego por temática.'))}<CategoryList locale={locale}/>
    {categoryIds.map((id)=><section className="home-section" key={id}><div className="section-head"><h2>{categories[id].title[locale]}</h2>
      <Link className="text-link" href={categoryPath(locale,id)}>{t('Explore category','Explorar categoría')}<ArrowRight size={15}/></Link></div>
      <GameGrid locale={locale} entries={games.filter((game)=>game.category===id)}/></section>)}</>;
  if(key==='daily')return <>{intro(t('Five daily challenges, refreshed at 00:00 UTC.','Cinco retos diarios que se renuevan a las 00:00 UTC.'))}
    <DailyClock locale={locale}/><section className="home-section"><DailyCards locale={locale}/></section>
    {privilegedConfigured()&&<section className="prose-panel"><h2>{t('Compete online','Compite en línea')}</h2><p>{t('Play a server-verified set of football or capital-city questions.','Juega una ronda de fútbol o capitales con verificación en el servidor.')}</p>
      <Link className="btn secondary" href={pagePath(locale,'rankings')}>{t('Open leaderboards','Abrir clasificaciones')}</Link></section>}</>;
  if(key==='favorites')return <>{intro(t('Your saved games.','Tus juegos guardados.'))}<Shelf locale={locale} shelf="favorites"/></>;
  if(key==='settings')return <>{intro()}<Preferences locale={locale}/></>;
  if(key==='profile'){
    const identity=await currentUser();
    return <>{intro(t('Your practice records, activity and streaks.','Tus récords, actividad y rachas de práctica.'))}<PersonalStats locale={locale}/>
      <div className="prose-panel"><Link className="btn secondary" href={pagePath(locale,'account')}>{identity?t('Manage account','Gestionar cuenta'):t('Play with an account','Jugar con una cuenta')}</Link></div></>;
  }
  if(key==='duels'){
    const invitation=str(query.code);
    return <>{intro(t('Compare today’s verified scores in a room for two.','Compara las puntuaciones verificadas de hoy en una sala para dos.'))}
      {privilegedConfigured()?<Duels locale={locale} invitation={invitation&&/^[A-Fa-f0-9]{16}$/.test(invitation)?invitation.toUpperCase():undefined}/>:
        <EmptyState locale={locale} title={t('Private rooms are unavailable','Salas privadas no disponibles')} description={t('Play as a guest in the arcade.','Juega como invitado en el arcade.')}/>}</>;
  }
  if(key==='rankings'){
    const selected=str(query.challenge);
    const challenge:RankedChallenge=selected==='football'?'football':'world';
    const requested=str(query.period);
    const period=rankPeriods.find((item)=>item===requested)??'daily';
    const sql=privilegedConfigured()?db():null;
    const listed=sql?await sql`select * from public.get_ranked_leaderboard(${challenge},${periodStart(period,utcDate())})`
      .then((data)=>({data,error:false}),()=>({data:[],error:true})):undefined;
    const scores=(listed?.data??[]) as {username:string;avatar:string;score:number;duration_ms:number;played_on:string}[];
    const path=pagePath(locale,'rankings');
    const periodNames:Record<RankPeriod,string>={daily:t('Today','Hoy'),weekly:t('This week','Esta semana'),monthly:t('This month','Este mes'),all:t('All time','Histórico')};
    return <>{intro(t('Verified football and geography scores under automatically generated aliases.','Puntuaciones verificadas de fútbol y geografía con alias generados automáticamente.'))}
      {sql&&<><div className="row">{rankedChallenges.map((item)=><Link className={'btn '+(item===challenge?'primary':'secondary')} key={item}
        aria-current={item===challenge?'page':undefined} href={path+'?challenge='+item+'&period='+period}>{item==='football'?t('Football','Fútbol'):t('World capitals','Capitales del mundo')}</Link>)}</div>
        <section className="prose-panel"><h2><Trophy size={21} style={{display:'inline'}}/> {t('Leaderboard','Clasificación')}</h2>
          <div className="row">{rankPeriods.map((item)=><Link key={item} aria-current={item===period?'page':undefined}
            className={'btn '+(item===period?'primary':'secondary')} href={path+'?challenge='+challenge+'&period='+item}>{periodNames[item]}</Link>)}</div>
          {listed?.error?<p role="status">{t('Scoreboard is temporarily unavailable.','La clasificación está temporalmente indisponible.')}</p>:
            scores.length?<ol className="leaderboard-list">{scores.map((score,i)=><li key={score.username}><span>{i+1}</span><span>{score.username}</span><strong>{score.score} pts</strong></li>)}</ol>:
            <p style={{marginTop:12}}>{t('No published scores for this period yet.','Aún no hay puntuaciones públicas en este periodo.')}</p>}
        </section></>}
      <RankedSession key={challenge} locale={locale} challenge={challenge} available={Boolean(sql)}/>
      {sql&&<div className="prose-panel"><Link href={pagePath(locale,'duels')} className="text-link">{t('Challenge a friend','Reta a un amigo')}<ArrowRight size={16}/></Link></div>}</>;
  }
  if(key==='account'){
    if(!authConfigured())return <>{intro()}<div className="prose-panel"><LockKeyhole size={23}/><p>{t('Account sign-in is unavailable in this guest preview. Favorites and practice records are saved locally.','El acceso a cuentas no está disponible en esta vista previa. Los favoritos y récords se guardan en este dispositivo.')}</p>
      <Link className="btn primary" href={pagePath(locale,'games')}>{t('Play as guest','Jugar como invitado')}</Link></div></>;
    const identity=await currentUser();
    const mode=str(query.mode);
    const resetToken=str(query.token);
    if(!identity||mode==='reset'){
      const shown=mode==='signup'||mode==='forgot'||mode==='verify'||mode==='reset'&&resetToken?mode:'signin';
      return <>{intro(t('An account is optional for practice games.','La cuenta es opcional para los juegos de práctica.'))}
        {(mode==='invalid-link'||(mode==='reset'&&!resetToken))&&<p role="status" className="error-text">{t('This email link could not be verified. Request a fresh link.','No se pudo verificar el enlace. Solicita uno nuevo.')}</p>}
        {mode==='reset-success'&&<p role="status">{t('Password updated. Sign in with your new password.','Contraseña actualizada. Inicia sesión con la nueva contraseña.')}</p>}
        <AccountForm key={shown} locale={locale} mode={shown} token={resetToken} google={process.env.GOOGLE_OAUTH_ENABLED==='true'}/></>;
    }
    const profileRows=await playerQueries(identity.id,(sql)=>[sql`select username,avatar from public.profiles where id=${identity.id}`])
      .then((rows)=>rows[0],()=>[]);
    const profile=profileRows[0] as {username:string;avatar:string}|undefined;
    const aliasSql=db();
    const rankingAlias=aliasSql?await aliasSql`select public.player_public_alias(${identity.id}::uuid) as alias`.then((rows)=>rows[0]?.alias as string|undefined,()=>undefined):undefined;
    return <>{intro(identity.email)}
      <form action={signOut.bind(null,locale)}><button className="btn secondary" type="submit">{t('Sign out','Cerrar sesión')}</button></form>
      <ProfileForm locale={locale} profile={profile??undefined} rankingAlias={rankingAlias}/><AccountData locale={locale} deletion={process.env.NEON_AUTH_SELF_DELETE_ENABLED==='true'}/></>;
  }
  if(key==='admin'){
    const identity=await currentUser();
    if(!identity)notFound();
    const [membership]=await playerQueries(identity.id,(sql)=>[sql`select user_id from public.admin_members where user_id=${identity.id}`]);
    if(!membership.length)notFound();
    const reports=await playerQueries(identity.id,(sql)=>[sql`select id,game,body,state,created_at::text from public.feedback_reports
      where state='open' order by created_at desc limit 50`]).then((rows)=>({data:rows[0],error:false}),()=>({data:[],error:true}));
    return <>{intro(t('Review player reports. Actions are logged.','Revisa informes de jugadores. Las acciones quedan registradas.'))}
      {reports.error?<p role="status">{t('Reports are unavailable.','Los informes no están disponibles.')}</p>:reports.data?.length?
        reports.data.map((report)=><article className="prose-panel" key={report.id}><span className="counter">{report.game??t('General','General')} · {calendar(locale,report.created_at)}</span>
          <p>{report.body}</p><form action={moderateReport.bind(null,locale)} className="row">
            <input type="hidden" name="id" value={report.id}/>
            <button className="btn primary" type="submit" name="action" value="reviewed"><ShieldCheck size={17}/>{t('Mark reviewed','Marcar como revisado')}</button>
            <button className="btn secondary" type="submit" name="action" value="dismissed">{t('Dismiss report','Descartar informe')}</button>
          </form></article>):<div className="prose-panel"><p>{t('No open reports.','No hay informes abiertos.')}</p></div>}</>;
  }
  if(key==='contact'){
    const game=gameById(str(query.game)??'');
    return <>{intro(game?.title[locale]??t('Report a game issue or send a suggestion.','Informa de un error en un juego o envía una sugerencia.'))}<Feedback locale={locale} game={game?.id} ready={privilegedConfigured()}/></>;
  }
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
    about:[brand.name+' is a browser arcade with original short games and daily challenges. It covers football, geography, words, trivia, logic and arcade skills. The featured games are selected by the project team.',
      brand.name+' es un arcade de navegador con juegos cortos originales y retos diarios. Incluye fútbol, geografía, palabras, cultura general, lógica y habilidad. El equipo del proyecto selecciona los juegos destacados.'],
    privacy:['Guest favorites, color preference and practice records are stored in your browser. If accounts are enabled, Managed Neon Auth processes email and session data and stores signed-in favorites, game activity and practice records. Public leaderboards automatically show game counts, session time and verified scores under a generated alias. Your email, chosen username, avatar and full practice history are not shown. This preview uses no advertising or analytics tags.',
      'Los favoritos, el tema y los récords de invitado se guardan en tu navegador. Si las cuentas están habilitadas, Neon Auth gestiona el correo, los datos de sesión y guarda los favoritos, la actividad y los récords de práctica con sesión iniciada. Las clasificaciones públicas muestran automáticamente el número de partidas, tiempo de sesión y puntuaciones verificadas con un alias generado. No se muestran tu correo, nombre de usuario, avatar ni historial completo de práctica. Esta vista previa no usa etiquetas publicitarias ni analíticas.'],
    cookies:['The preview uses browser storage for game progress and preferences. Signed-in accounts use essential session cookies. You can change local privacy preferences in Settings.',
      'La vista previa usa almacenamiento del navegador para las partidas y preferencias. Las cuentas usan cookies de sesión esenciales. Puedes cambiar tus preferencias de privacidad en Ajustes.'],
    terms:['This preview is for testing free browser games. Public rankings use an automatically generated alias. The content and scores can change as the platform is tested.',
      'Esta vista previa sirve para probar juegos gratuitos de navegador. Las clasificaciones públicas usan un alias generado automáticamente. El contenido y las puntuaciones pueden cambiar durante las pruebas.'],
  };
  const about=copy[key];
  return <>{intro()}<section className="prose-panel"><p>{about?t(...about):brand.description[locale]}</p>
    <Link className="btn secondary" href={key==='cookies'||key==='privacy'?pagePath(locale,'settings')+'#consent':pagePath(locale,'games')}>
      {key==='cookies'||key==='privacy'?t('Privacy preferences','Preferencias de privacidad'):t('Explore games','Explorar juegos')}</Link>
  </section></>;
}
