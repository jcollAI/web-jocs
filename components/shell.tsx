'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowDownToLine, CircleUserRound, Compass, Flame, Gamepad2, Globe2, Heart, House, LayoutGrid, Menu, Moon, Search, Settings, Sun, Trophy, X, ChevronDown } from 'lucide-react';
import { brand } from '@/lib/brand';
import { categories, categoryIds, categoryPath, games, gamePath } from '@/lib/catalog';
import { langName, pagePath, say, sectionFromPath, type Locale, type Section } from '@/lib/i18n';
import { listenForArcadeSession, refreshArcadeAccount, updateArcade, useArcade } from '@/lib/storage';

const languagePath = (pathname: string, current: Locale, target: Locale) => {
  const [, , path, slug] = pathname.split('/');
  const section = path && sectionFromPath(current, path);
  if (!section) return pagePath(target);
  if (section === 'games' && slug) {
    const game = games.find((entry) => entry.slug[current] === slug);
    if (game) return gamePath(target, game);
  }
  if (section === 'categories' && slug) {
    const category = categoryIds.find((id) => categories[id].slug[current] === slug);
    if (category) return categoryPath(target, category);
  }
  return pagePath(target, section);
};

export function Shell({ locale, children, connected = false }: { locale: Locale; children: React.ReactNode; connected?:boolean }) {
  const t = (en: string, es: string) => say(locale, en, es);
  const path = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [menu, setMenu] = useState(false);
  const [language, setLanguage] = useState(false);
  const state = useArcade();
  const menuItems = [
    { key: undefined, label: t('Home','Inicio'), icon: House },
    { key: 'games', label: t('All games','Todos los juegos'), icon: Gamepad2 },
    { key: 'categories', label: t('Categories','Categorías'), icon: LayoutGrid },
    { key: 'daily', label: t('Daily challenges','Retos diarios'), short: t('Daily','Retos'), icon: Flame },
    { key: 'rankings', label: t('Leaderboards','Clasificaciones'), short: t('Ranks','Clasificación'), icon: Trophy },
    { key: 'favorites', label: t('Favorites','Favoritos'), icon: Heart },
    { key: 'profile', label: t('My profile','Mi perfil'), short: t('Profile','Perfil'), icon: CircleUserRound },
    { key: 'settings', label: t('Settings','Ajustes'), icon: Settings },
  ] satisfies { key?: Section; label: string; short?: string; icon: typeof House }[];
  const active = (key?: Section) => key ? path.split('/').slice(0, 3).join('/') === pagePath(locale, key) : path === pagePath(locale);
  const other = locale === 'en' ? 'es' : 'en';

  useEffect(() => { document.documentElement.dataset.theme = state.theme; }, [state.theme]);
  useEffect(() => {
    if(!connected)return;
    const refresh=()=>void refreshArcadeAccount();
    refresh();
    window.addEventListener('focus',refresh);
    window.addEventListener('pageshow',refresh);
    window.addEventListener('online',refresh);
    window.addEventListener('storage',listenForArcadeSession);
    return ()=>{
      window.removeEventListener('focus',refresh);
      window.removeEventListener('pageshow',refresh);
      window.removeEventListener('online',refresh);
      window.removeEventListener('storage',listenForArcadeSession);
    };
  },[connected]);
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined);
    }
  }, []);

  function navigation(mobile = false) {
    const visible = mobile ? menuItems.filter((item) => [undefined, 'games', 'daily', 'rankings', 'profile'].includes(item.key)) : menuItems;
    return visible.map(({ key, label, short, icon: Icon }) => (
      <Link key={key ?? 'home'} href={pagePath(locale, key)} aria-current={active(key) ? 'page' : undefined}
        className={active(key) ? 'active' : ''} onClick={() => setMenu(false)}>
        <Icon size={mobile ? 20 : 18} aria-hidden="true" />
        <span>{mobile ? short ?? (key === 'games' ? t('Games','Juegos') : label) : label}</span>
        {key === 'daily' && !mobile && <i className="nav-dot" />}
      </Link>
    ));
  }

  return <>
    <a className="skip-link" href="#content">{t('Skip to content','Saltar al contenido')}</a>
    <aside className={'sidebar' + (menu ? ' is-open' : '')}>
      <BrandLink locale={locale} />
      <div className="sidebar-content">
        <nav aria-label={t('Main navigation','Navegación principal')} className="side-nav">{navigation()}</nav>
        <div className="sidebar-bottom">
          <div className="mini-daily"><span className="mini-icon"><Flame size={17} /></span>
            <div><strong>{t('A fresh run every day','Una partida nueva cada día')}</strong><Link href={pagePath(locale,'daily')}>{t('Explore daily challenges','Ver retos diarios')}</Link></div>
          </div>
          <Link className="quiet-link install-nav" href={pagePath(locale,'settings') + '#install'}><ArrowDownToLine size={16} />{t('Install app','Instalar aplicación')}</Link>
        </div>
      </div>
    </aside>
    {menu && <button className="menu-backdrop" type="button" aria-label={t('Close menu','Cerrar menú')} onClick={() => setMenu(false)} />}
    <div className="workspace">
      <header className="topbar">
        <button className="icon-btn mobile-menu" type="button" aria-label={menu ? t('Close menu','Cerrar menú') : t('Open menu','Abrir menú')} onClick={() => setMenu(!menu)}>{menu ? <X /> : <Menu />}</button>
        <span className="mobile-brand"><BrandLink locale={locale} /></span>
        <form className="search" role="search" onSubmit={(event) => {
          event.preventDefault();
          router.push(pagePath(locale,'games') + (query.trim() ? '?q=' + encodeURIComponent(query.trim()) : ''));
          setQuery('');
        }}>
          <button type="submit" aria-label={t('Search','Buscar')}><Search size={18}/></button>
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t('Search games…','Buscar juegos…')} aria-label={t('Search games','Buscar juegos')} maxLength={80} />
        </form>
        <div className="top-actions">
          <div className="language-picker">
            <button className="icon-btn lang-btn" type="button" onClick={() => setLanguage(!language)} aria-expanded={language} aria-label={t('Change language','Cambiar idioma')}><Globe2 size={17}/><span>{locale.toUpperCase()}</span><ChevronDown size={13}/></button>
            {language && <div className="language-menu">
              <span>{langName[locale]}</span>
              <Link href={languagePath(path, locale, other)} lang={other} onClick={() => setLanguage(false)}>{langName[other]}</Link>
            </div>}
          </div>
          <button className="icon-btn theme-btn" type="button" aria-label={t('Toggle color theme','Cambiar tema de color')}
            onClick={() => updateArcade((previous) => ({ ...previous, theme: previous.theme === 'dark' ? 'light' : 'dark' }))}>
            {state.theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}
          </button>
          <Link className="top-profile" href={pagePath(locale,'account')} aria-label={t('Account','Cuenta')}><CircleUserRound size={19}/><span>{t('Account','Cuenta')}</span></Link>
        </div>
      </header>
      <main id="content" className="main-content">{children}</main>
      <footer className="footer">
        <div><BrandLink locale={locale} /><p>{brand.description[locale]}</p></div>
        <nav aria-label={t('Information','Información')}>
          <Link href={pagePath(locale,'about')}>{t('About','Sobre nosotros')}</Link>
          <Link href={pagePath(locale,'guides')}>{t('Game guides','Guías')}</Link>
          <Link href={pagePath(locale,'privacy')}>{t('Privacy','Privacidad')}</Link>
          <Link href={pagePath(locale,'cookies')}>{t('Cookies','Cookies')}</Link>
          <Link href={pagePath(locale,'terms')}>{t('Terms','Condiciones')}</Link>
          <Link href={pagePath(locale,'contact')}>{t('Feedback','Comentarios')}</Link>
        </nav>
      </footer>
    </div>
    <nav aria-label={t('Mobile navigation','Navegación móvil')} className="mobile-nav">{navigation(true)}</nav>
  </>;
}

export function BrandLink({ locale }: { locale: Locale }) {
  return <Link href={pagePath(locale)} className="brand">
    <Image src="/icons/mark.svg" width={34} height={34} alt="" priority />
    <span>{brand.name}<b>.</b></span>
  </Link>;
}

export function EmptyState({ locale, title, description }: { locale: Locale; title: string; description: string }) {
  return <div className="empty-state"><Compass size={28} aria-hidden="true"/><strong>{title}</strong><p>{description}</p>
    <Link href={pagePath(locale,'games')} className="btn secondary">{say(locale,'Explore games','Explorar juegos')}</Link></div>;
}
