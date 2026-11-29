# Desplegament

## Previsualització de desenvolupament

L'aplicació s'executa al núvol amb `npm run build` i `npm run start -- --hostname 0.0.0.0 --port 3000`. `/en` és la portada. Amb Supabase buit es mostra el mode convidat. `X-Robots-Tag`, metadades i robots bloquegen la indexació de previsualització.

Per a proves amb una base dedicada, utilitza Supabase CLI o components Auth, PostgreSQL i PostgREST propis. Aplica les migracions en ordre. Assigna les variables de `.env.example`. `AUTH_REDIRECT_ORIGIN` ha de coincidir amb l'URL externa i el proveïdor Auth ha de permetre `/auth/callback` d'aquell origen. Usa una safata de correu de proves o un SMTP de previsualització que no enviï a adreces reals.

## Desplegament allotjat

1. Tria el commit del repositori `jcollAI/web-jocs`, valida el resultat del flux `Verify` i conserva el SHA aprovat. [GitHub Actions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml)
2. Crea un projecte de desplegament independent en un pla que admeti l'ús comercial i un projecte Supabase dedicat. Aplica migracions a una base buida de previsualització. Configura credencials i URL d'Auth en l'entorn Preview.
3. Desplega la branca `preview` amb `ENABLE_INDEXING=false` i conserva el SHA allotjat. Verifica des de l'URL HTTPS el mode convidat, el registre, el correu de prova, la recuperació, el perfil, els rànquings, un duel amb dos comptes, l'administració i la capçalera `X-Robots-Tag`. Conserva la previsualització per a la revisió del titular.
4. Amb l'autorització del titular, configura domini, DNS i HTTPS. Inclou `SITE_URL` i habilita `ENABLE_INDEXING` només a l'entorn de producció. Enllaça Search Console i comprova sitemap i canònics.
5. Conserva la versió anterior per a rollback. Si una migració és incompatible, restaura una còpia en una base independent i avalua el canvi abans de modificar dades reals.

El connector ha confirmat que `jcoll4` té els dos projectes gratuïts actius. La consulta de preu retorna 0 USD/mes per a un projecte Free, subjecte a disposar de quota. Espera una plaça lliure en una organització autoritzada per provisionar la base aïllada. Mentrestant executa les migracions i les proves connectades amb Supabase efímer a GitHub Actions. [Facturació i quota de Supabase](https://supabase.com/docs/guides/platform/billing-on-supabase)

**Netlify Free** és l'opció validada a documentació per a una previsualització pilot. El compte connectat té un equip Free. El pla admet projectes comercials i té 300 crèdits mensuals, amb límit dur i sense recàrrega automàtica. L'adaptador OpenNext admet App Router, rutes de servidor, Server Actions i imatges optimitzades. Per a un projecte privat Free, el titular hi accedeix amb la seva sessió de Netlify. Les invitacions i la protecció per contrasenya requereixen Pro. Abans de donar la previsualització per verificada, comprova les cookies i la redirecció d'Auth, les capçaleres i la porta privada a la URL real. [Ús comercial](https://www.netlify.com/platform/) · [Plans](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/) · [Next.js a Netlify](https://docs.netlify.com/build/frameworks/framework-setup-guides/nextjs/overview/) · [Visibilitat](https://docs.netlify.com/manage/security/secure-access-to-sites/project-visibility/)

Vercel Hobby admet l'ús personal no comercial. El connector de Vercel identifica l'equip, amb el pla encara per verificar. [Vercel Fair Use](https://vercel.com/docs/limits/fair-use-guidelines)

## Previsualització publicada

[Codex Sites](https://kivorra-arcade-preview.joancoll2007.chatgpt.site) allotja una exportació estàtica privada del catàleg. Fes servir el compte de ChatGPT titular per obrir-la. Pertany a un projecte de previsualització independent. El directori `/workspace/kivorra-site` conté el checkout del Site al núvol, amb el mateix catàleg i motors. L’exportació també es desa a la branca `site-preview` del paquet Git. El commit `c9b7060` correspon a la versió 2 activa del Site. Les rutes d'Auth, API i moderació funcionen a l'aplicació principal quan la base de dades està configurada.

Per actualitzar la previsualització, copia les modificacions revisades de fitxers públics i components de joc al checkout del Site, executa el build i prova l'exportació. Conserva el manifest `.openai/hosting.json` amb el projecte existent. Utilitza una nova credencial de font temporal amb el connector Sites i publica com a privat el commit i l'arxiu que hi corresponen. No conservis el token al checkout.

Per reproduir la prova connectada, el flux `Verify` inicia Supabase CLI amb PostgreSQL, Auth, PostgREST i Mailpit al runner de GitHub, aplica les dues migracions i executa Playwright amb `KIVORRA_CONNECTED_E2E=true`. Si repeteixes el flux en un entorn al núvol propi, engega Supabase CLI des de l'arrel del repositori. Exporta les variables de `.env.example` i `KIVORRA_MAILPIT_URL` amb valors de la teva instància de proves. Conserva `SUPABASE_SECRET_KEY` i `COMPETITION_SECRET` a l'entorn del servidor.

## Clonar o recuperar el projecte

Clona el repositori amb `git clone --branch main https://github.com/jcollAI/web-jocs.git kivorra`. Si treballes amb el paquet lliurat, executa `git clone --branch main kivorra-arcade.bundle kivorra`. Tots dos orígens ofereixen l'historial i els fitxers de codi i documentació. `origin/site-preview` conté la font de l'exportació privada. Obre una còpia de treball amb `git worktree add -b site-preview ../kivorra-site origin/site-preview` si necessites publicar una revisió. Conserva el directori principal a la branca `main` per al desenvolupament de la versió connectada.
