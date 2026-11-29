export const brand = {
  name: 'Kivorra',
  color: '#a489ff',
  dark: '#10101a',
  description: {
    en: 'Free browser games, bite-size daily challenges and personal bests.',
    es: 'Juegos gratis en el navegador, retos diarios y récords personales.',
  },
} as const;

export const productionOrigin = process.env.SITE_URL?.replace(/\/$/, '');
export const indexable = process.env.ENABLE_INDEXING === 'true' && Boolean(productionOrigin) &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production');
