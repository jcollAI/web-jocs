# Informe de lliurament

**Kivorra Arcade** és el nom provisional. La identitat combina el símbol del llamp, el violeta elèctric i il·lustracions originals. La recerca conté 15 propostes de nom i una llista curta amb el resultat del registrador. [Identitat i noms](docs/BRAND.md)

## Previsualització i serveis

| Àrea | Estat | Evidència |
| --- | --- | --- |
| Previsualització | Implementada i verificada | [Kivorra a Codex Sites](https://kivorra-arcade-preview.joancoll2007.chatgpt.site). Accés privat amb ChatGPT. Catàleg convidat i cinc reptes diaris. |
| Producció | Pendent d'autorització | Es reserva per al domini i la versió connectada que aprovi el titular. |
| GitHub | Historial verificat al remot | Repositori públic amb `main`, `site-preview` i el flux `Verify`. [Repositori](https://github.com/jcollAI/web-jocs) · [GitHub Actions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml) |
| Supabase | Verificat a l'entorn de proves | Auth, PostgreSQL, PostgREST i Mailpit amb una base aïllada. El límit gratuït continua ocupat amb dos projectes actius. El flux de GitHub usa una base efímera amb les migracions del repositori. |
| Vercel i Netlify | Connexions comprovades | Netlify identifica un equip Free amb 300 crèdits mensuals i admet Next.js i ús comercial. El pla de l'equip Vercel continua per verificar. [Condicions de desplegament](DEPLOYMENT.md) |
| Cloud Browser | Verificat | Joc iniciat al núvol i porta d'accés del Site comprovada sense sessió. |

## Funcionalitats

| Àrea | Estat | Abast |
| --- | --- | --- |
| Catàleg, cercador i navegació | Implementats i verificats | 30 jocs i sis categories amb rutes EN/ES, mode clar i fosc, navegació mòbil i il·lustracions. |
| Reptes, progrés i compartició | Implementats i verificats | Cinc rotacions UTC, ratxes, favorits, rècords, assoliments locals i targeta de resultats. |
| Comptes, puntuació i moderació | Implementats i verificats amb dades de prova | Registre i recuperació, exportació i eliminació, importació de progrés, puntuació autoritativa de capitals i futbol i moderació amb auditoria. |
| Duels | Implementats i verificats amb dades de prova | Dues persones comparen els resultats verificats del dia amb una invitació i classificació privada. Realtime, sistema d'amics i tornejos pendents. |
| PWA | Parcialment implementada | Manifest i reobertura offline verificada amb Snake. Compatibilitat d'instal·lació en dispositius físics pendent. |
| Rendiment mòbil | Millorat i provat al núvol | LCP medià de 2,80 s a 2,66 s i CLS de 0,15715 a 0,00054. El llindar d'LCP de 2,5 s continua pendent. [Mesura](https://github.com/jcollAI/web-jocs/actions/runs/46255669299) |
| SEO | Parcialment implementat | Pàgines de joc amb canonical/hreflang condicionals, sitemap, robots, Open Graph, breadcrumbs, guies i protecció de previsualització. Search Console i mètriques de camp pendents. |
| AdSense i analítica | Parcialment implementats | Etiqueta de verificació i ads.txt condicionals. CMP certificada, GA4, càrrega d'anuncis, H5 i aprovació de Google pendents. |
| Idiomes addicionals i administració editorial | Pendents | Català, francès, alemany i portuguès. Editor de preguntes, jocs i traduccions. |

[Catàleg](docs/CATALOG.md) · [Arquitectura](ARCHITECTURE.md) · [Fonts i llicències](DATA-SOURCES.md) · [Seguretat](SECURITY.md) · [Proves i limitacions](TESTING.md)

## Cost i continuació

La despesa addicional del torn és de **0 USD**. Els escenaris d'entre 10.000 i cinc milions de visites mensuals consten amb hipòtesis, transferència, peticions i usuaris actius amb compte. [Costos](COSTS.md)

El primer pas per allotjar la previsualització connectada és obtenir una base de dades aïllada gratuïta. Els altres projectes queden fora d'aquest desplegament. Abans de producció calen nom i domini aprovats, dades del titular i autorització expressa. La revisió d'AdSense requereix una autorització posterior. [Tasques i bloquejos](TASKS.md) · [Desplegament](DEPLOYMENT.md) · [AdSense](ADSENSE-CHECKLIST.md)
