# Verificació al núvol

Proves executades el 29 de novembre de 2026 sobre Linux amb Node 24, Chromium i una base de dades de proves separada.

| Comprovació | Resultat |
| --- | --- |
| TypeScript estricte i ESLint | Passats. |
| Build Next.js de producció | Passat. Portada i 72 rutes de jocs i categories prerenderitzades en EN i ES. |
| Proves de lògica i integració PostgreSQL | 15 passades. Inclouen una mostra de 120 sudokus amb solució única, validació del catàleg, rotació UTC, paraules, mecàniques d'arcade, RLS i canònics recíprocs. |
| Playwright en Chromium | 39 passades en la comprovació completa. Inclou els 30 jocs, un repte diari complet, el mode infinit de futbol, favorits, llengua, preferències, compartició i Snake offline. |
| Navegació mòbil i accessibilitat | Viewport i controls tàctils emulats a Playwright i revisió visual ràpida en mode fosc. Axe sense incidències als criteris comprovats a la portada d'escriptori. |
| Comptes i moderació | Playwright contra un projecte Neon descartable amb Managed Better Auth. Els comptes de prova tenen domini reservat i inicien sessió sense confirmar el correu, igual que els comptes reals. La recepció real dels correus es prova per separat. |
| Duels | Dos participants autenticats, actualització de sala i rebuig d'accés o entrada d'un tercer. |
| Dependències | L'auditoria npm va retornar zero vulnerabilitats conegudes, tant per al conjunt complet com per a producció. |
| Exportació privada | El build estàtic s'ha provat a part amb Playwright. La previsualització a Codex Sites ha confirmat un desplegament privat i retorna HTTP 401 sense sessió. |
| SEO de previsualització | Robots, noindex, manifest, icones i 404 comprovats. La ruta ads.txt retorna 404 quan la verificació està desactivada. |
| Firefox i WebKit | Les execucions no s'han pogut completar. Firefox no ha pogut obrir un perfil de prova. WebKit requereix biblioteques del sistema absents en aquesta màquina. |
| Dispositius i navegadors físics | Pendents iOS, Android, macOS, Windows, Safari i Edge amb dispositius reals. |

## Rendiment de laboratori

Lighthouse 13.6.0 en mode mòbil sobre la portada local amb el build final va donar **94/100 de rendiment**, **100/100 d’accessibilitat** i **100/100 de bones pràctiques**. LCP **3,0 s**, CLS **0,0004** i TBT **60 ms**. El LCP d’aquesta passada supera l’objectiu de 2,5 s. L’auditoria de l’enllaç de compte mòbil passa després de la correcció. La indexació desactivada redueix el resultat SEO de la previsualització. Són mesures de laboratori. Queden pendents l’INP i els altres indicadors de camp.

## Repetir les comprovacions

El flux `Verify` comprova codi, unitats, compilació i jocs en mode convidat. El flux manual `Verify isolated Neon preview` requereix secrets d’una branca aïllada i executa `@connected`. [GitHub Actions](https://github.com/jcollAI/web-jocs/actions)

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

Amb la base de proves configurada, defineix `KIVORRA_CONNECTED_E2E=true` i `KIVORRA_NEON_TEST_FIXTURES=I-OWN-A-DISPOSABLE-NEON-BRANCH`. **No utilitzis producció**: el test crea i elimina comptes sintètics sense alterar-ne la verificació. Consulta [DEPLOYMENT.md](DEPLOYMENT.md).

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

## Classificació per joc amb Neon

`tests/unit/game-rankings.test.ts` executa la migració de classificacions en PostgreSQL (PGlite): valida l'intent de cinc preguntes al servidor, l'aïllament per compte i joc, la no-publicació de perfils privats, l'exclusió d'intents incomplets, els totals verificats i la paginació de 50 persones per pàgina. `tests/e2e/game-leaderboard.spec.ts` comprova amb respostes d'API controlades la ruta de capitals, el missatge honest d'un joc sense marcador i una ronda sencera al mòbil a 320 px.

La classificació inclou els modes verificats de capitals i trajectòries de futbol i els qüestionaris sense imatges identificables. Els modes locals, d'arcade i els concursos visuals segueixen sent de pràctica; les seves marques **no** es publiquen. Els totals sumen intents verificats finalitzats; el temps és temps transcorregut que mesura el servidor, no temps actiu davant la pantalla.

## Classificacions automàtiques

Les 36 pàgines de joc tenen una classificació de participació que publica un àlies generat, nombre de partides registrades i temps de sessió (inclou les pauses). El servidor emet i consumeix un identificador de sessió per usuari i joc. Aquesta taula no verifica la jugada ni accepta puntuacions del navegador. La classificació competitiva separada comprova la resposta al servidor en 17 jocs, incloent-hi les respostes escrites de Player Signal i Scene Sleuth i l'ordre de Time Stack.

Les proves cobreixen la separació per joc i compte, la no-repetició de resultats, la caducitat, l'eliminació associada al compte i el recorregut d'una partida al navegador. No es publiquen correus, noms de perfil, ni la llista de partides individuals.

### Modes competitius dels 36 jocs

Els 19 motors addicionals validen els moviments contra un estat privat del servidor. Els intents competitius són separats de la pràctica, un per joc, idioma i dia UTC; les classificacions comparen la millor marca (punts o encerts, menys moviments o menys temps segons el joc). Els jocs amb cronòmetre compten també la latència de xarxa; la validació no garanteix que darrere de cada jugada hi hagi una persona. Quan es completa un intent, també es compta a la participació.

`tests/e2e/ranked-play.spec.ts` inicia els 19 motors en una branca de Neon descartable, verifica privadesa i revisions, i completa Snake a 320 px fins que surt automàticament a les dues classificacions. Les proves de cada motor cobreixen jugades vàlides i intents rebutjats; la prova PostgreSQL comprova l’ordre de punts i temps, l’aïllament per idioma i l’exclusió de l’estat privat i les partides incompletes. Aplica la migració additiva (0008) abans de desplegar aquesta versió.

### Filtres de pràctica dels quizzes

Els quatre jocs de preguntes de clubs (rutes, pistes, radar i comparació) permeten triar una lliga, les cinc grans o totes les lligues representades al catàleg. El filtre usa la trajectòria sènior, no la nacionalitat. Les estadístiques mantenen la seva competició i el seu període originals. El Mundial té filtres propis per tema i període, perquè els partits de seleccions no són partits de lliga. La resta de quizzes filtren per continents, temàtiques, patrons o períodes segons el contingut real; si una selecció té menys preguntes, la ronda és més curta i no barreja preguntes d’una altra categoria.

Els filtres només s’apliquen a la pràctica, no al repte diari ni a la classificació competitiva. `tests/unit/quiz-filter-integration.test.ts` comprova tots els filtres oferts, els dos jugadors de cada comparació i que el repte diari no canvia. `tests/e2e/quiz-filters.spec.ts` (geografia i Radar) verifica selecció i resultat al navegador.

## Ordinary-play world rankings (unified ruleset)

- The normal **Start game** button renders the existing game engine, for guests and signed-in players. Standard, unfiltered, non-daily, non-endless play requests a verified session and submits moves automatically. Other settings remain practice so scores from different rules are not mixed.
- Replay validators reproduce original rule outcomes from seeds and actions. They do not prove a human supplied those actions. Reflex Flash instead records the three timed responses on the server. Old competitive scores are not converted into this separate ruleset, and private duel rounds remain available inside their rooms.
- Apply `0009_public_ranking_nicknames.sql` and `0010_unified_ranked_games.sql` to an isolated Neon branch before connected tests. Verify account ownership, guest isolation, fresh ranked submission, positional lookup outside the top 50, nickname publication/reset, and private account export.
- `npm test`: scoped checks for the word, knowledge, football, logic and arcade families, including incomplete/invalid traces, known outputs and public nickname ownership. `npm run test:e2e -- --grep-invert @connected`: simulation of an automatic result from the actual mobile Snake board; guest path and legacy-link redirection. Run connected cases only with the documented disposable Neon fixture configuration.
