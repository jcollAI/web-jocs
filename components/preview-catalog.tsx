'use client';
import { useSearchParams } from 'next/navigation';
import { categories,games } from '@/lib/catalog';
import { normalize } from '@/lib/games/random';
import { say,type Locale } from '@/lib/i18n';
import { GameGrid } from './catalog-ui';
import { EmptyState } from './shell';

export default function PreviewCatalog({locale}:{locale:Locale}){
  const query=(useSearchParams().get('q')??'').slice(0,80);
  const needle=normalize(query);
  const results=needle?games.filter((game)=>normalize([
    game.title[locale],game.slug[locale],game.description[locale],categories[game.category].title[locale],
  ].join(' ')).includes(needle)):games;
  return <>{needle&&<p className="muted" style={{marginBottom:12}}>{say(locale,'Results for','Resultados para')} “{query}”</p>}
    {results.length?<GameGrid locale={locale} entries={results}/>:<EmptyState locale={locale} title={say(locale,'No matches','Sin resultados')}
      description={say(locale,'Try a game title or a category name.','Busca por el título del juego o por categoría.')}/>}</>;
}
