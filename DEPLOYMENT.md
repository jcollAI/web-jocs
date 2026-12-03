# Desplegament de Kivorra

## Base de dades i comptes

Crea un projecte **Neon dedicat a Kivorra**, amb PostgreSQL i Managed Better Auth. No reutilitzis cap base de Gymvo o CookAI. Neon Auth ha de tenir habilitat el registre amb correu i contrasenya i la recuperació de contrasenya; no s’envien correus de confirmació en registrar-se. Per a una base només temporal i sense comptes reals es pot fer servir [Claimable Neon](https://neon.com/claimable-neon); si no es reclama, caduca en 72 hores. Les credencials PostgreSQL roten quan es completa la reclamació.

1. Des d'una còpia amb Node 22 o superior, executa `npm ci`. Amb el `DATABASE_URL` del projecte de proves (mai el de producció), executa `npm run db:migrate`. L'ordre i els digests de les migracions es verifiquen automàticament.
2. Defineix `AUTH_REDIRECT_ORIGIN` amb l'origen exacte que obrirà el navegador (protocol i domini, sense ruta). A Neon Auth, afegeix el mateix valor als [dominis de confiança](https://neon.com/docs/auth/guides/configure-domains). Per validar la recuperació, prova-la amb una bústia de proves controlada: el fet que una sol·licitud de correu sigui acceptada no demostra que s'hagi lliurat.
3. Configura les variables de `.env.example`. `DATABASE_URL`, `NEON_AUTH_COOKIE_SECRET` (almenys 32 caràcters aleatoris) i `COMPETITION_SECRET` són secrets de runtime, no de compilació. `NEON_AUTH_BASE_URL` és el valor que dona Neon Auth. No afegeixis credencials a Git, HTML, sortides de diagnòstic ni paràmetres d'URL.
4. Si ja hi hagués comptes reals en un altre proveïdor, abans d'una migració de producció caldria inventariar les dades, fer una còpia i definir com s'enllacen els UUID i es recupera l'accés. Aquest canvi no importa ni sobreescriu comptes d'altres projectes.

Per a proves en local, `npm run build && npm run start` i obre `/en`. Si no hi ha variables de Neon, l'aplicació ofereix només el mode convidat. Les proves Playwright `@connected` requereixen una branca Neon descartable, habilitada explícitament com descriu [TESTING.md](TESTING.md).

## Cloudflare: previsualització privada

El target és exclusivament `kivorra-private-preview`, mai el Worker publicat `silent-snow-7c62`. No canvies DNS, dominis ni rutes de producció.

1. Executa `npm run cf:build` seguida de `npm run cf:check` (pujada simulada). `npm run cf:local` prova l'artefacte en el runtime local de Workers i només escolta a loopback. `npm run build` sol no prepara el Worker d'OpenNext.
2. Abans d'activar una URL, configura els secrets de base, auth i competició i el secret `KIVORRA_PREVIEW_PASSWORD`: 24–128 caràcters aleatoris base64url. El nom d'usuari de la porta de previsualització és `kivorra`. Aquesta porta és independent dels comptes dels jocs.
3. El fitxer versionat desactiva `workers.dev` i les URL de versions. Quan s'hagi verificat la configuració, activa **només** el `workers.dev` del Worker independent. Sense secret vàlid el Worker retorna 503. Sense usuari i contrasenya correctes retorna 401, inclosos API, icones i altres fitxers estàtics. Amb accés cada resposta manté `Cache-Control: private, no-store` i `X-Robots-Tag: noindex, nofollow`. Torna a comprovar-ho després de cada desplegament.
4. Amb un compte de proves nou i verificat, completa una partida. Comprova que el rànquing mostri automàticament l’àlies generat, la partida i el temps, sense cap acció al perfil ni dades personals. Comprova la puntuació només als jocs que la validen. Amb dos comptes, verifica que l'altre compte no pugui llegir progrés privat ni la ronda activa. Fes aquestes proves abans d'obrir producció.
5. Cloudflare Access és una alternativa per limitar l'accés per correu. L'alta inicial de Zero Trust Free exigeix dades de pagament; no l'activis sense autorització expressa. `noindex` per si sol no proporciona privacitat.

L'[exportació anterior a Codex Sites](https://kivorra-arcade-preview.joancoll2007.chatgpt.site) és estàtica i separada. No pot gestionar comptes ni rànquings connectats.

Fonts: [OpenNext a Cloudflare](https://developers.cloudflare.com/workers/framework-guides/web-apps/opennext/) · [Assets protegits pel Worker](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) · [Alta Zero Trust](https://developers.cloudflare.com/cloudflare-one/setup/).

## Cloudflare: publicació

La configuració `wrangler.production.jsonc` prepara el Worker `silent-snow-7c62` sense la contrasenya de previsualització i amb les URL desactivades per defecte. El fitxer `wrangler.jsonc` continua apuntant exclusivament a `kivorra-private-preview`. No canvies la integració Git ni provis un desplegament real amb les credencials de la previsualització.

1. Executa `npm run cf:build` i `npx --no-install wrangler deploy --dry-run --config wrangler.production.jsonc`. Això valida l'empaquetat, no activa cap URL.
2. Configura un remitent SMTP autoritzat segons la [llista de comprovació de Neon](https://neon.com/docs/auth/production-checklist#email-provider). Desactiva la confirmació obligatòria i tots els avisos de verificació. Comprova en una bústia controlada que el registre i l'inici de sessió no generen correu; només una sol·licitud de recuperació ha de generar un missatge. Comprova que el missatge arriba, que l'enllaç funciona, que la contrasenya antiga deixa de funcionar i que les sessions anteriors es tanquen. Una resposta HTTP d'èxit no acredita el lliurament.
3. En producció apunta a la branca de producció de Neon, no a la branca de proves. Configura els secrets només al Worker, fixa i autoritza l'origen HTTPS exacte, desactiva l'accés de localhost a Neon Auth i guarda la versió activa de Cloudflare abans de canviar-la.
4. Activa només la ruta pública aprovada després de les proves de correu. Verifica joc com a convidat, accés amb compte, rànquing i recuperació des de l'URL pública. No activis URL de versions ni indexació per defecte.
