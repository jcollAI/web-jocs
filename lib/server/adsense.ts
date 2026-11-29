import 'server-only';
import { indexable } from '@/lib/brand';

export function verifiedPublisher(){
  const publisher=process.env.NEXT_PUBLIC_ADSENSE_PUBLISHER_ID?.trim();
  return indexable&&process.env.ADSENSE_SITE_VERIFICATION==='true'&&publisher&&/^ca-pub-[0-9]{16}$/.test(publisher)
    ?publisher:undefined;
}
