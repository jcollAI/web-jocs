import type { MetadataRoute } from 'next';
import { categoryIds, games, categoryPath, gamePath } from '@/lib/catalog';
import { indexable, productionOrigin } from '@/lib/brand';
import { locales, pagePath, type Locale } from '@/lib/i18n';
export const dynamic='force-static';

export default function sitemap(): MetadataRoute.Sitemap {
  if (!indexable) return [];
  const entries: Array<(locale: Locale) => string> = [
    (locale) => pagePath(locale),
    ...(['games', 'categories', 'daily', 'about', 'guides'] as const).map((section) => (locale: Locale) => pagePath(locale, section)),
    ...categoryIds.map((id) => (locale: Locale) => categoryPath(locale, id)),
    ...games.map((entry) => (locale: Locale) => gamePath(locale, entry)),
  ];
  return entries.flatMap((path) => locales.map((locale) => ({
    url: productionOrigin + path(locale),
    alternates: { languages: { en: productionOrigin + path('en'), es: productionOrigin + path('es'), 'x-default': productionOrigin + path('en') } },
  })));
}
