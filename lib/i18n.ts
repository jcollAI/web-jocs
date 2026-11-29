export const plannedLocales = ['en', 'es', 'ca', 'fr', 'de', 'pt'] as const;
export const locales = ['en', 'es'] as const;
export type Locale = typeof locales[number];
export type Text = Record<Locale, string>;
export const bilingual = (en: string, es: string): Text => ({ en, es });
export const isLocale = (value: string): value is Locale => locales.some((locale) => locale === value);
export const say = (locale: Locale, en: string, es: string) => locale === 'en' ? en : es;
export const langName: Text = { en: 'English', es: 'Español' };

const sections = {
  games: bilingual('games', 'juegos'),
  categories: bilingual('categories','categorias'),
  daily: bilingual('daily', 'retos'),
  rankings: bilingual('rankings', 'clasificaciones'),
  favorites: bilingual('favorites', 'favoritos'),
  profile: bilingual('profile', 'perfil'),
  settings: bilingual('settings', 'ajustes'),
  about: bilingual('about', 'sobre-nosotros'),
  privacy: bilingual('privacy', 'privacidad'),
  cookies: bilingual('cookies', 'cookies'),
  terms: bilingual('terms', 'condiciones'),
  guides: bilingual('guides', 'guias'),
  contact: bilingual('contact', 'contacto'),
  account: bilingual('account', 'cuenta'),
  admin: bilingual('admin', 'administracion'),
  duels: bilingual('duels','duelos'),
} as const;

export type Section = keyof typeof sections;
export function sectionFromPath(locale: Locale, value: string): Section | undefined {
  return (Object.keys(sections) as Section[]).find((key) => sections[key][locale] === value);
}

export function pagePath(locale: Locale, section?: Section, slug?: string) {
  return '/' + [locale, section && sections[section][locale], slug].filter(Boolean).join('/');
}
