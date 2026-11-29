import Link from 'next/link';

export default function NotFound() {
  return <section className="prose-panel"><h1>Game, page or category unavailable</h1><p>Página, juego o categoría no disponible.</p>
    <div className="row"><Link className="btn primary" href="/en/games">Explore games</Link><Link className="btn secondary" href="/es/juegos">Explorar juegos</Link></div></section>;
}
