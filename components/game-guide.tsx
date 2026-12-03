import Link from 'next/link';
import { CircleHelp, Gamepad2, Lightbulb, Target, Trophy } from 'lucide-react';
import { gameGuide } from '@/lib/games/guides';
import { pagePath,say,type Locale } from '@/lib/i18n';

export function GameGuide({ locale, id }: { locale: Locale; id: string }) {
  const t=(en:string,es:string)=>say(locale,en,es);
  const guide=gameGuide(id);
  return <section className="game-guide" id="how-to-play" aria-labelledby="how-to-play-title">
    <header className="guide-head">
      <span className="guide-symbol"><CircleHelp size={22} aria-hidden="true"/></span>
      <div><h2 id="how-to-play-title">{t('How to play','Cómo jugar')}</h2><p>{guide.objective[locale]}</p></div>
    </header>
    <div className="guide-layout">
      <ol className="guide-steps">
        {guide.steps.map((step,i)=><li key={step.en}><span aria-hidden="true">{i+1}</span><p>{step[locale]}</p></li>)}
      </ol>
      <dl className="guide-facts">
        <div><dt><Gamepad2 size={16} aria-hidden="true"/>{t('Controls','Controles')}</dt><dd>{guide.controls[locale]}</dd></div>
        <div><dt><Trophy size={16} aria-hidden="true"/>{t('Scoring','Puntuación')}</dt><dd>{guide.score[locale]}</dd></div>
      </dl>
    </div>
    <aside className="guide-tip" aria-label={t('Tip','Consejo')}>
      <Lightbulb size={18} aria-hidden="true"/><p><strong>{t('Tip','Consejo')}: </strong>{guide.tip[locale]}</p>
    </aside>
    <footer className="guide-footer">
      <span><Target size={15} aria-hidden="true"/>{t('Practice scores stay separate from the competitive leaderboard.','La puntuación de práctica no entra en la clasificación competitiva.')}</span>
      <Link href={pagePath(locale,'contact')+'?game='+id}>{t('Report a game issue','Informar de un problema')}</Link>
    </footer>
  </section>;
}
