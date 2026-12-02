# Verificació al núvol

Proves executades el 29 de novembre de 2026 sobre Linux amb Node 24, Chromium i una base de dades de proves separada.

| Comprovació | Resultat |
| --- | --- |
| TypeScript estricte i ESLint | Passats. |
| Build Next.js de producció | Passat. Portada i 72 rutes de jocs i categories prerenderitzades en EN i ES. |
| Proves de lògica i integració PostgreSQL | 15 passades. Inclouen una mostra de 120 sudokus amb solució única, validació del catàleg, rotació UTC, paraules, mecàniques d'arcade, RLS i canònics recíprocs. |
| Playwright en Chromium | 39 passades en la comprovació completa. Inclou els 30 jocs, un repte diari complet, el mode infinit de futbol, favorits, llengua, preferències, compartició i Snake offline. |
| Navegació mòbil i accessibilitat | Viewport i controls tàctils emulats a Playwright i revisió visual ràpida en mode fosc. Axe sense incidències als criteris comprovats a la portada d'escriptori. |
| Comptes i moderació | Proves amb Supabase Auth real, PostgreSQL i PostgREST a Docker. Mailpit captura correu de confirmació i recuperació. Playwright valida accés, importació, puntuació classificada, exportació, eliminació i moderació auditada. |
| Duels | Dos participants autenticats, actualització de sala i rebuig d'accés o entrada d'un tercer. |
| Dependències | L'auditoria npm va retornar zero vulnerabilitats conegudes, tant per al conjunt complet com per a producció. |
| Exportació privada | El build estàtic s'ha provat a part amb Playwright. La previsualització a Codex Sites ha confirmat un desplegament privat i retorna HTTP 401 sense sessió. |
| SEO de previsualització | Robots, noindex, manifest, icones i 404 comprovats. La ruta ads.txt retorna 404 quan la verificació està desactivada. |
| Firefox i WebKit | Les execucions no s'han pogut completar. Firefox no ha pogut obrir un perfil de prova. WebKit requereix biblioteques del sistema absents en aquesta màquina. |
| Dispositius i navegadors físics | Pendents iOS, Android, macOS, Windows, Safari i Edge amb dispositius reals. |

## Rendiment de laboratori

Lighthouse 13.6.0 en mode mòbil sobre la portada local amb el build final va donar **94/100 de rendiment**, **100/100 d’accessibilitat** i **100/100 de bones pràctiques**. LCP **3,0 s**, CLS **0,0004** i TBT **60 ms**. El LCP d’aquesta passada supera l’objectiu de 2,5 s. L’auditoria de l’enllaç de compte mòbil passa després de la correcció. La indexació desactivada redueix el resultat SEO de la previsualització. Són mesures de laboratori. Queden pendents l’INP i els altres indicadors de camp.

## Repetir les comprovacions

El flux `Verify` executa les proves de joc amb el build de convidat. Després inicia Supabase CLI amb PostgreSQL, Auth, PostgREST i Mailpit al mateix runner, aplica les migracions i executa les proves `@connected` amb un segon build. El procés utilitza les credencials de la instància de proves i l'elimina en acabar. [GitHub Actions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml)

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit --omit=dev
```

Amb la base de proves configurada en una altra sessió, defineix `KIVORRA_CONNECTED_E2E=true`, `KIVORRA_MAILPIT_URL` i les variables Supabase. Les proves connectades creen comptes de prova en aquella instància. El correu queda a la safata de proves. Consulta [DEPLOYMENT.md](DEPLOYMENT.md) abans de connectar cap credencial.

## Pendents de prova

Desplegament connectat i recuperació amb correu real, OAuth de Google, flux amb CMP certificada, publicitat aprovada, tots els idiomes, càrrega en volum i recuperació de còpies. No s'han simulat impressions, clics publicitaris ni dades de trànsit.

## Qüestionaris del 30 de novembre

El catàleg de 34 jocs té onze qüestionaris. Les proves unitàries comproven la selecció per nivell en vint llavors, opcions úniques per idioma, recursos visuals, fonts, rotació UTC, capitals amb funcions oficials específiques i les dues progressions alternades. Playwright inicia tots els jocs, completa un Mundial en Difícil amb una resposta incorrecta i comprova el joc de química en castellà amb controls tàctils. El flux de Cloudflare repeteix l'arrencada de jocs sobre l'exportació estàtica i valida les rutes de tots dos idiomes.
 
## Ampliació de futbol

Les proves unitàries comproven que cada portada tingui un fitxer propi, que les cruïlles tinguin una solució sense repeticions, que els partits tinguin onze titulars i que cada filtre retorni parelles comparables. Playwright cobreix els escuts, les dues pistes, una alineació, la revelació d'una casella i els dos jocs afegits.

## Controls de joc i reptes a 320 píxels

Els recorreguts Playwright de convidat comproven la llista de reptes en una columna a 320 px, el marcador de progrés del dia i l'accés tàctil a pausa, represa i tauler. El repte diari de banderes comprova el focus de represa amb teclat, el bloqueig del tauler durant la pausa i l'actualització del marcador en acabar.

## Rotació de preguntes en pràctica

Les proves unitàries comparen dues rondes consecutives en tots els qüestionaris de selecció múltiple i a cada dificultat. També comproven que, quan s’esgoten les preguntes elegibles, es recuperen primer les menys recents, i que l’historial de pràctica no modifica el repte diari UTC. Playwright completa dues rondes de Deep Earth en difícil amb una recàrrega entremig i comprova que no comparteixen preguntes.
