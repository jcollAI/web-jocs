# Progrés del 29 de novembre de 2026

**Previsualització privada a Codex Sites.** El propietari hi accedeix amb ChatGPT. La versió 2 del Site correspon al commit de previsualització `c9b7060` i inclou els 30 jocs de pràctica i els cinc reptes UTC en anglès i castellà. La prova d'empaquetat ha iniciat Flag Sprint, ha respost una ronda i ha utilitzat el cercador. La porta d'accés externa retorna HTTP 401 sense sessió. [Obrir Kivorra Arcade Preview](https://kivorra-arcade-preview.joancoll2007.chatgpt.site)

**Entorn connectat de proves.** Next.js i Supabase Auth, PostgREST i PostgreSQL han executat registre, verificació i recuperació de correu, accés, perfil, importació de favorits, puntuació validada, moderació i duels privats. En aquest entorn, Mailpit captura els correus de prova. No hi ha comptes reals de jugadors.

**GitHub.** L'historial complet de `main` i `site-preview` s'ha pujat a `jcollAI/web-jocs`, amb la visibilitat pública que ha triat el propietari. GitHub Actions executa el flux `Verify` per a `main`. [Repositori](https://github.com/jcollAI/web-jocs) · [Execucions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml)

**Serveis.** Supabase ha denegat un tercer projecte gratuït. Vercel no identifica el pla amb el connector. Netlify identifica un equip Free per a una alternativa posterior. Codex Sites allotja la previsualització convidada. La despesa addicional és de 0 USD.

**Producte i SEO.** El catàleg és editorial. S'ha habilitat navegació i cercador, mode clar i fosc, resultats, ratxes, favorits, compartició i PWA. Les URLs canòniques i hreflang de producció depenen d'un origen confirmat i de l'activació d'indexació. Per preparar AdSense hi ha una ruta ads.txt i una etiqueta de verificació opcionals. La revisió, la CMP, Analytics i qualsevol activació d'anuncis són pendents.

**Continuació.** Llegeix [TASKS.md](TASKS.md), [DEPLOYMENT.md](DEPLOYMENT.md) i [TESTING.md](TESTING.md). Conserva el nom provisional fins que el titular triï una opció. [Identitat i noms](docs/BRAND.md) · [Recerca de mercat](docs/MARKET.md)

## 30 de novembre de 2026

- El catàleg passa a 34 jocs en anglès i castellà. S’hi afegeixen Orbit Logic, Element Lab, Deep Earth i World Cup Vault.
- Els set qüestionaris existents canvien de contingut, pistes o distractors amb la dificultat. Els quatre nous incorporen 183 preguntes entre bancs redactats i variants a partir de dades. Bright Rounds i Fact Pulse n’afegeixen 26 més.
- L’activitat de pràctica i els cinc reptes diaris es mantenen com a recorreguts de convidat. Els jocs afegits desen el progrés al navegador i queden fora dels rànquings verificats.
- `codex/quiz-upgrade` conté la versió connectada per revisar. `codex/cloudflare-quiz-package` construeix el paquet estàtic de 34 jocs per a Cloudflare Pages, amb indexació desactivada. [Catàleg](docs/CATALOG.md) · [Fonts](DATA-SOURCES.md)
 
## Ampliació dels jocs de futbol

- El catàleg incorpora 36 portades pròpies en WebP. Es generen a partir dels dissenys del catàleg abans de compilar.
- Club Routes utilitza escuts originals amb sigles. Eleven Reveal demana l'onze d'un partit real per posicions. Crossclub genera taulers resolubles amb el banc ampliat i permet revelar qualsevol casella.
- Higher|Lower inclou estadístiques de jugadors i títols de clubs amb competició i període explícits. Player Signal comença amb dues pistes. World Cup Vault inclou preguntes sobre golejadors i partits amb marcador.
- Touchline Rivals té mode diari, rival de màquina i dos jugadors al mateix dispositiu amb rellotges opcionals per torn. Player Radar té mode diari i pràctica i compara selecció, posició i clubs.

## 2 de desembre de 2026: pràctica i reptes al mòbil

- La pràctica guarda al navegador les preguntes mostrades per joc i dificultat i prioritza les que encara no s’han vist. Els reptes diaris mantenen la selecció UTC independent de l’historial.
- Les targetes de repte mostren el joc, l’estat i el progrés del dia al dispositiu. S’han ampliat els controls tàctils i s’ha millorat la pausa amb teclat.

- Orbit Logic i Deep Earth guanyen cinc preguntes difícils cadascun en anglès i castellà, amb fonts de la NASA, NOAA i USGS.

## Comptes, contingut i entorn de proves de Cloudflare

- El progrés del compte es sincronitza en una base separada del convidat; els resultats de pràctica no passen al rànquing verificat. La migració aplica polítiques d’accés per propietari.
- S’ha ampliat la pràctica de futbol i de tots els jocs de selecció múltiple. [Comptatges per joc](docs/CONTENT-EXPANSION-2026-12-02.md).
- La configuració de Worker de proves és dedicada i denega l’accés si no té secret; les URL estan desactivades per defecte. El desplegament connectat requereix un Supabase separat i configurar credencials de la previsualització. [Desplegament](DEPLOYMENT.md).
