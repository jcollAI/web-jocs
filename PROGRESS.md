# Progrés del 29 de novembre de 2026

**Previsualització privada a Codex Sites.** El propietari hi accedeix amb ChatGPT. La versió 2 del Site correspon al commit de previsualització `c9b7060` i inclou els 30 jocs de pràctica i els cinc reptes UTC en anglès i castellà. La prova d'empaquetat ha iniciat Flag Sprint, ha respost una ronda i ha utilitzat el cercador. La porta d'accés externa retorna HTTP 401 sense sessió. [Obrir Kivorra Arcade Preview](https://kivorra-arcade-preview.joancoll2007.chatgpt.site)

**Entorn connectat de proves.** Next.js i Supabase Auth, PostgREST i PostgreSQL han executat registre, verificació i recuperació de correu, accés, perfil, importació de favorits, puntuació validada, moderació i duels privats. En aquest entorn, Mailpit captura els correus de prova. No hi ha comptes reals de jugadors.

**GitHub.** L'historial complet de `main` i `site-preview` s'ha pujat a `jcollAI/web-jocs`, amb la visibilitat pública que ha triat el propietari. GitHub Actions executa el flux `Verify` per a `main`. [Repositori](https://github.com/jcollAI/web-jocs) · [Execucions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml)

**Serveis.** Supabase ha denegat un tercer projecte gratuït. Vercel no identifica el pla amb el connector. Netlify identifica un equip Free per a una alternativa posterior. Codex Sites allotja la previsualització convidada. La despesa addicional és de 0 USD.

**Producte i SEO.** El catàleg és editorial. S'ha habilitat navegació i cercador, mode clar i fosc, resultats, ratxes, favorits, compartició i PWA. Les URLs canòniques i hreflang de producció depenen d'un origen confirmat i de l'activació d'indexació. Per preparar AdSense hi ha una ruta ads.txt i una etiqueta de verificació opcionals. La revisió, la CMP, Analytics i qualsevol activació d'anuncis són pendents.

**Continuació.** Llegeix [TASKS.md](TASKS.md), [DEPLOYMENT.md](DEPLOYMENT.md) i [TESTING.md](TESTING.md). Conserva el nom provisional fins que el titular triï una opció. [Identitat i noms](docs/BRAND.md) · [Recerca de mercat](docs/MARKET.md)

## Continuació del 29 de novembre

- La porta d'entrada de l'arcade prioritza la imatge del repte diari. La capçalera encaixa a 320 px en EN i ES. El subtítol i la disposició dels controls del repte mantenen la posició de les seccions mentre es carreguen les tipografies.
- A la comparació mòbil amb Lighthouse 13.6.0, la mediana de cinc passades dona LCP de 2,80 s a 2,66 s, CLS de 0,15715 a 0,00054 i rendiment de 88 a 95. L'objectiu d'LCP de 2,5 s encara és pendent. [Execució i mètriques](https://github.com/jcollAI/web-jocs/actions/runs/46255669299)
- WebKit i Edge han passat 40 proves cadascun. Firefox ha passat 39, amb l'emulació tàctil omesa per limitació del motor. Les tres execucions inclouen Supabase efímer, Mailpit, Auth, perfils, rànquings, moderació i duels. [Compatibilitat](https://github.com/jcollAI/web-jocs/actions/runs/46255669290)
- `jcoll4` ocupa les dues places de Supabase Free. El connector dona un preu de 0 USD/mes per al pla gratuït quan hi ha quota. Netlify Free admet OpenNext i accés privat per al titular. Cap cost addicional. [Condicions i represa](DEPLOYMENT.md)

La branca amb els canvis per integrar és `codex/kivorra-mobile`. Les execucions comparatives es conserven a `codex/mobile-lcp`. Quan hi hagi una plaça gratuïta autoritzada, valida el SHA al flux `Verify` i provisiona el parell Supabase i Netlify dedicat per a `preview`. La previsualització del catàleg a Codex Sites és la versió privada de convidat. [Verificació](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml) · [Previsualització de convidat](https://kivorra-arcade-preview.joancoll2007.chatgpt.site)
