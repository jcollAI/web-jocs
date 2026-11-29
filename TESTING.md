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
| Compatibilitat posterior a Linux | Firefox, WebKit i Microsoft Edge han executat les suites de convidat i connectada. Vegeu els resultats per motor més avall. |
| Dispositius físics | Pendent verificar Safari natiu i la instal·lació i l'offline en iOS i Android. La comprovació de Microsoft Edge s'ha executat en Linux al núvol. |

## Primera mesura de rendiment de laboratori

Lighthouse 13.6.0 en mode mòbil sobre la portada local amb el build final va donar **94/100 de rendiment**, **100/100 d’accessibilitat** i **100/100 de bones pràctiques**. LCP **3,0 s**, CLS **0,0004** i TBT **60 ms**. El LCP d’aquesta passada supera l’objectiu de 2,5 s. L’auditoria de l’enllaç de compte mòbil passa després de la correcció. La indexació desactivada redueix el resultat SEO de la previsualització. Són mesures de laboratori. Queden pendents l’INP i els altres indicadors de camp.

## Comparació mòbil a GitHub Actions

Cinc passades per versió al mateix runner Ubuntu 24.04. Next.js en mode de producció, portada `/en`, Lighthouse 13.6.0 i Chromium 159.0.8154.6. Emulació mòbil de 412 × 823 amb DPR 1,75, CPU alentida ×4, RTT simulat de 150 ms i 1.638 kbit/s. Cada passada obre un perfil de Chromium nou. La primera passada de cada build inclou la memòria cau freda de l'optimitzador d'imatge.

| Mediana | Referència `4c93103` | Canvis `0ec4f44` |
| --- | ---: | ---: |
| LCP | 2,80 s | 2,66 s |
| CLS | 0,15715 | 0,00054 |
| TBT | 111 ms | 127 ms |
| Rendiment | 88/100 | 95/100 |
| Accessibilitat | 100/100 | 100/100 |

El rang d'LCP va passar de 2,63–3,12 s a 2,50–3,11 s. La mediana encara supera els 2,5 s. El caràcter simulat de les mesures i la variabilitat entre passades limiten les conclusions sobre l'LCP de camp. [Mètriques i registres](https://github.com/jcollAI/web-jocs/actions/runs/46255669299) · [Configuració de mesura](https://github.com/jcollAI/web-jocs/blob/0ec4f4428cb899637a4e0e3667a54f16999a5895/.github/workflows/mobile-lcp.yml)

La imatge del repte es demana amb prioritat alta. Playwright ha verificat una petició a la imatge per visita i que la portada encaixa a 320 px en anglès i castellà, a 390 px en castellà, a 412 px en anglès, a 768 px en castellà i a 1.280 px en anglès. S'han revisat la capçalera de 320 px i el repte de 390 px en captures del navegador. Amb fonts retardades, els jocs destacats es movien 44,5 px a la referència i mantenen la mateixa posició en la versió corregida. [Proves de portada](https://github.com/jcollAI/web-jocs/actions/runs/46255669299)

## Compatibilitat a Linux

| Motor | Convidat | Connectat |
| --- | ---: | ---: |
| Firefox 159 | 36 superades, 1 omesa | 3 superades |
| WebKit 27.2 | 37 superades | 3 superades |
| Microsoft Edge | 37 superades | 3 superades |

L'emulació tàctil està omesa a Firefox perquè el motor de Playwright no admet el mode mòbil. L'auditoria axe s'executa en una pàgina pròpia per evitar la regressió de Firefox del build 1572 quan es fan consultes d'accessibilitat després d'axe. Les proves connectades usen Supabase i Mailpit efímers. WebKit s'ha verificat a Linux. La instal·lació de la PWA i l'offline en dispositius iOS i Android físics segueixen pendents. [Execució multiplataforma](https://github.com/jcollAI/web-jocs/actions/runs/46255669290) · [Regressió de Playwright](https://github.com/microsoft/playwright/issues/44135)

Per repetir els casos de convidat a Linux amb la matriu completa:

```sh
npm ci
npm run build
npx playwright install --with-deps chromium firefox webkit msedge
PLAYWRIGHT_COMPATIBILITY=true npm run test:e2e -- --grep-invert @connected
```

Afegeix `--project firefox`, `--project webkit` o `--project edge` per filtrar el motor. La configuració habitual de `Verify` conserva Chromium com a opció predeterminada.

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
