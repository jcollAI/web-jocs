import Link from 'next/link';
import { pagePath, say, type Locale } from '@/lib/i18n';
import type { PersonalStanding as Standing } from '@/lib/games/leaderboard';

export function PersonalStanding({locale,viewer,sessionUnavailable}:{locale:Locale;viewer?:Standing|null;sessionUnavailable?:boolean}){
  const t=(en:string,es:string)=>say(locale,en,es);
  return <section className="personal-standing" aria-label={t('Your world ranking','Tu puesto mundial')}>
    <h3>{t('Your world ranking','Tu puesto mundial')}</h3>
    {sessionUnavailable?<p role="status">{t('Your position is temporarily unavailable.','Tu puesto no está disponible temporalmente.')}</p>:
      viewer?<p><strong>{viewer.alias}</strong>{viewer.place===null
        ? ' · '+t('Not ranked yet. Finish a verified round to get a position.','Aún sin puesto. Completa una ronda verificada para conseguirlo.')
        : <> · <strong>#{viewer.place.toLocaleString(locale)}</strong></>}</p>:
      <p><Link className="text-link" href={pagePath(locale,'account')}>{t('Sign in to see your position','Inicia sesión para ver tu puesto')}</Link></p>}
  </section>;
}
