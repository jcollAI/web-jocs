# Desplegament

## Previsualització de desenvolupament

L'aplicació s'executa al núvol amb `npm run build` i `npm run start -- --hostname 0.0.0.0 --port 3000`. `/en` és la portada. Amb Supabase buit es mostra el mode convidat. `X-Robots-Tag`, metadades i robots bloquegen la indexació de previsualització.

Per a proves amb una base dedicada, utilitza Supabase CLI o components Auth, PostgreSQL i PostgREST propis. Aplica les migracions en ordre. Assigna les variables de `.env.example`. `AUTH_REDIRECT_ORIGIN` ha de coincidir amb l'URL externa i el proveïdor Auth ha de permetre `/auth/callback` d'aquell origen. Usa una safata de correu de proves o un SMTP de previsualització que no enviï a adreces reals.

## Desplegament allotjat

1. Tria el commit del repositori `jcollAI/web-jocs`, valida el resultat del flux `Verify` i conserva el SHA aprovat. [GitHub Actions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml)
2. Crea un projecte de desplegament independent en un pla que admeti l'ús comercial i un projecte Supabase dedicat. Aplica migracions a una base buida de previsualització. Configura credencials i URL d'Auth en l'entorn Preview.
3. Deploy a la branca `preview` amb `ENABLE_INDEXING=false`. Verifica l'URL retornat, el recorregut de registre, els jocs i les capçaleres. Mantingues la previsualització fins a l'aprovació.
4. Amb l'autorització del titular, configura domini, DNS i HTTPS. Inclou `SITE_URL` i habilita `ENABLE_INDEXING` només a l'entorn de producció. Enllaça Search Console i comprova sitemap i canònics.
5. Conserva la versió anterior per a rollback. Si una migració és incompatible, restaura una còpia en una base independent i avalua el canvi abans de modificar dades reals.

Vercel Hobby es limita a ús personal no comercial. El connector ha confirmat accés a l'equip però no ha retornat el seu pla. La creació del projecte Supabase allotjat va fallar pel límit de dos projectes gratuïts actius del compte. [Vercel Fair Use](https://vercel.com/docs/limits/fair-use-guidelines)

## Previsualització publicada

[Codex Sites](https://kivorra-arcade-preview.joancoll2007.chatgpt.site) allotja una exportació estàtica privada del catàleg. Fes servir el compte de ChatGPT titular per obrir-la. Pertany a un projecte de previsualització independent. El directori `/workspace/kivorra-site` conté el checkout del Site al núvol, amb el mateix catàleg i motors. L’exportació també es desa a la branca `site-preview` del paquet Git. El commit `c9b7060` correspon a la versió 2 activa del Site. Les rutes d'Auth, API i moderació funcionen a l'aplicació principal quan la base de dades està configurada.

Per actualitzar la previsualització, copia les modificacions revisades de fitxers públics i components de joc al checkout del Site, executa el build i prova l'exportació. Conserva el manifest `.openai/hosting.json` amb el projecte existent. Utilitza una nova credencial de font temporal amb el connector Sites i publica com a privat el commit i l'arxiu que hi corresponen. No conservis el token al checkout.

Per a la prova connectada, l'entorn d'aquest torn ha executat PostgreSQL 17.7, Supabase Auth 2.199.0, PostgREST 14.18 i Mailpit 1.28 en una xarxa Docker separada. Els ports de la base, REST, Auth i correu es mantenen en l'entorn de proves. `/tmp/kivorra-backend/app.env` conté la configuració efímera d'aquesta màquina i queda fora de Git. Per repetir la prova en una màquina nova, engega Supabase amb el projecte `kivorra` des del directori `supabase`, aplica les migracions i configura un SMTP de captura Mailpit. Assigna les variables de l'exemple i `KIVORRA_MAILPIT_URL`, i executa les proves amb `KIVORRA_CONNECTED_E2E=true`.

## Clonar o recuperar el projecte

Clona el repositori amb `git clone --branch main https://github.com/jcollAI/web-jocs.git kivorra`. Si treballes amb el paquet lliurat, executa `git clone --branch main kivorra-arcade.bundle kivorra`. Tots dos orígens ofereixen l'historial i els fitxers de codi i documentació. `origin/site-preview` conté la font de l'exportació privada. Obre una còpia de treball amb `git worktree add -b site-preview ../kivorra-site origin/site-preview` si necessites publicar una revisió. Conserva el directori principal a la branca `main` per al desenvolupament de la versió connectada.

## Worker privat de Kivorra a Cloudflare

Aquesta configuració crea un Worker de revisió independent (`kivorra-private-preview`). No canviïs el `name` a `web-jocs`, no modifiquis les rutes de producció i no connectis ni Gymvo ni CookAI. S'utilitza l'adaptador OpenNext per mantenir Next.js i l'actual flux de compilació; el `proxy.ts` Node encara requereix una prova connectada en `workerd` abans de donar Auth per verificat. La previsualització empra els WebP propis sense un servei d'optimització d'imatges de pagament i força `noindex`.

1. Amb Node 22 o superior, executa `npm ci`, `npm run cf:build` i `npm run cf:check`. `cf:check` és un desplegament simulat, sense pujada. `npm run cf:local` verifica l'artefacte al runtime local de Workers i només escolta a loopback. `npm run build` sol no prepara `.open-next/worker.js` i per tant no serveix com a únic pas previ a `wrangler preview`.
2. Si autoritzes un desplegament, fes-lo només sota el nom independent indicat. El fitxer versionat deixa **desactivats** tant `workers.dev` com les URLs de Preview. No queda cap URL habilitat de manera automàtica. No afegeixis cap domini ni ruta pública.
3. Per obrir una URL de revisió, configura primer el secret de runtime `KIVORRA_PREVIEW_PASSWORD` per al Worker (o per al Preview si utilitzes `wrangler preview`), amb una contrasenya aleatòria base64url de 24 a 128 caràcters. El nom d'usuari és `kivorra`. Utilitza el tauler de Cloudflare o el formulari interactiu de `wrangler secret put KIVORRA_PREVIEW_PASSWORD`; mai una variable de compilació, URL, captura, fitxer Git o log. Els assets passen pel mateix control que HTML i API, i sense secret vàlid la previsualització respon 503.
4. Activa només la URL de revisió del Worker dedicat. Un navegador nou ha de rebre `401` abans de poder veure la portada, un joc, una imatge directa i una ruta API. Amb autorització, les pàgines i els assets han de respondre `200`; comprova `X-Robots-Tag: noindex, nofollow`. Conserva `preview_urls=false` si només necessites el `workers.dev` del Worker independent, i no activis cap alias innecessari. Un desplegament posterior amb el fitxer versionat pot tornar a desactivar la URL; verifica l'estat i la protecció després de cada canvi.
5. Cloudflare Access és una alternativa per a regles per correu. Es pot protegir un Worker concret, però l'alta inicial de Zero Trust Free exigeix dades de pagament, encara que no hi hagi càrrec. No l'activis sense l'acció expressa del titular. El control de contrasenya descrit és només per a previsualització, no substitueix els comptes del joc.

### Base de dades de la previsualització

Sense un Supabase independent amb Auth i PostgREST, aquest Worker només es pot verificar com a convidat. Les proves CI amb una base temporal no són una base allotjada. Obre el mode connectat només si tens un backend aïllat verificat: aplica migracions, configura `NEXT_PUBLIC_SUPABASE_URL` i `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` durant la compilació, configura també les variables necessàries en l'entorn de runtime, i guarda `SUPABASE_SECRET_KEY` i `COMPETITION_SECRET` com a secrets de runtime. Defineix `AUTH_REDIRECT_ORIGIN` i la redirecció exacta `/auth/callback`; verifica el flux amb correu de prova, dos comptes i un navegador nou. No connectis bases d'altres productes.

Supabase Free compta dos projectes actius entre organitzacions on l'usuari n'és propietari o administrador. Crear una altra organització no allibera cap plaça. PostgreSQL gratuït per si sol (p. ex., Neon) no substitueix l'Auth i el PostgREST de Supabase sense adaptar l'aplicació. Supabase sobre Docker és una opció en un servidor separat ja disponible, però cal allotjament persistent, TLS, correu i manteniment; no pressuposis cost zero final si l'allotjament no està confirmat.

Fonts: [OpenNext a Cloudflare](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) · [Assets protegits pel Worker](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) · [Cloudflare Access per a Workers](https://developers.cloudflare.com/workers/configuration/cloudflare-access/) · [Alta Zero Trust](https://developers.cloudflare.com/learning-paths/clientless-access/initial-setup/create-zero-trust-org/) · [Límit de projectes Supabase Free](https://supabase.com/docs/guides/platform/billing-on-supabase).
