import type { MetadataRoute } from 'next';
import { indexable, productionOrigin } from '@/lib/brand';

export const dynamic='force-static';

export default function robots(): MetadataRoute.Robots {
  return indexable
    ? { rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/auth/', '/en/account', '/es/cuenta', '/en/admin', '/es/administracion'] }, sitemap: productionOrigin + '/sitemap.xml' }
    : { rules: { userAgent: '*', disallow: '/' } };
}
