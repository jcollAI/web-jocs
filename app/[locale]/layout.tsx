import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/geist';
import '../globals.css';
import type { Metadata } from 'next';
import { brand, indexable, productionOrigin } from '@/lib/brand';
import { isLocale } from '@/lib/i18n';
import { notFound } from 'next/navigation';
import { Shell } from '@/components/shell';
import { authConfigured } from '@/lib/server/supabase';
import { verifiedPublisher } from '@/lib/server/adsense';

const publisher=verifiedPublisher();

export const metadata: Metadata = {
  ...(productionOrigin ? { metadataBase: new URL(productionOrigin) } : {}),
  title: { default: brand.name, template: '%s · ' + brand.name },
  applicationName: brand.name,
  robots: { index: indexable, follow: indexable },
  icons: { icon: '/icons/mark.svg', apple: '/icons/icon-192.png' },
  manifest: '/manifest.webmanifest',
  ...(publisher?{other:{'google-adsense-account':publisher}}:{}),
};

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <html lang={locale} suppressHydrationWarning><body><Shell locale={locale} connected={authConfigured()}>{children}</Shell></body></html>;
}
