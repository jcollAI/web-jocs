import type { Metadata } from 'next';
import { brand, indexable, productionOrigin } from './brand';
import type { Locale } from './i18n';

export function seo(locale: Locale, title: string, description: string, path: (locale: Locale) => string, art?: string): Metadata {
  return {
    title, description,
    ...(productionOrigin ? {
      alternates: {
        canonical: path(locale),
        languages: { en: path('en'), es: path('es'), 'x-default': path('en') },
      },
      openGraph: {
        type: 'website', title, description, siteName: brand.name, url: path(locale), locale: locale === 'en' ? 'en_US' : 'es_ES',
        images: [art ? '/art/' + art + '.webp' : '/art/hero.webp'],
      },
    } : {}),
    robots: { index: indexable, follow: indexable },
  };
}
