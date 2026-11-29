# Tasques

## Implementades i verificades al núvol

- [x] Historial de `main` i `site-preview` pujat a `jcollAI/web-jocs` amb lockfile i flux de verificació actiu. [GitHub Actions](https://github.com/jcollAI/web-jocs/actions/workflows/verify.yml)
- [x] Trenta jocs de pràctica, sis categories, cinc reptes UTC, cerca i pressupost d'imatges.
- [x] Progrés local amb favorits, resultats, ratxes i jocs recents. Disseny mòbil, anglès i castellà.
- [x] RLS, validació server-side, rànquings de capitals i futbol, duels privats i moderació d'informes.
- [x] Registre, confirmació, recuperació, sessió, actualització de perfil, importació de favorits, exportació i eliminació amb dades de prova.
- [x] Build estàtic convidat publicat com a previsualització privada. Cap contractació.
- [x] Millorar el rendiment i l'estabilitat de la portada mòbil. LCP medià 2,66 s, CLS 0,00054 i cap desbordament a 320 px en EN i ES. [Lighthouse](https://github.com/jcollAI/web-jocs/actions/runs/46255669299)
- [x] Executar les proves de convidat i les connectades en WebKit, Firefox i Edge a Linux. [Resultats](https://github.com/jcollAI/web-jocs/actions/runs/46255669290)

## Implementades parcialment

- [ ] PWA. La instal·lació i l'offline es proveeixen per a un subconjunt de jocs. Cal provar la instal·lació als dispositius físics.
- [ ] Competitiu. Dos tipus classificatoris i duels asíncrons. Pendents altres jocs, rànquing entre amics, connexió en directe, tornejos i detecció avançada d'abús.
- [ ] Administració. Moderació i auditoria disponibles. Pendents editor de jocs i preguntes, traduccions, planificació i panell d'analítica.
- [ ] Comptes. Importació explícita de progrés. Pendent sincronització automàtica entre dispositius, correu de producció i prova d'OAuth de Google.
- [ ] SEO i monetització. Metadata, sitemap i verificació d'AdSense preparats. Pendents CMP certificada, GA4, Search Console, ubicacions publicitàries i H5 autoritzat.

## Pendents

- [ ] Completar català, francès, alemany i portuguès. Ampliar i validar trajectòries de futbol, vocabularis i les preguntes.
- [ ] Assolir un LCP mòbil de 2,5 s i mesurar LCP, CLS i INP en camp quan hi hagi trànsit representatiu.
- [ ] Verificar la PWA en dispositius físics iOS i Android i les versions natives de Safari i Edge en més plataformes.
- [ ] Afegir proves de càrrega, monitorització i auditoria externa de seguretat.
- [ ] Revisar nom i disponibilitat de marca abans de qualsevol registre, adquirir el domini només amb autorització i completar els textos legals amb dades reals.
- [ ] Obtenir consentiment per a producció i, en un pas posterior, per a enviar a revisió d'AdSense.

## Bloquejos externs i punt de continuació

1. `jcoll4` continua amb dos projectes Supabase Free actius. Quan hi hagi una plaça gratuïta en una organització autoritzada, provisiona un projecte de previsualització aïllat i aplica-hi les dues migracions. Usa Supabase efímer a CI mentrestant.
2. Prepara un projecte dedicat de Netlify Free amb visibilitat privada i `ENABLE_INDEXING=false`. Connecta-hi la branca `preview` al SHA que hagi passat `Verify`. Valida Auth, RLS, rànquings, duels i moderació a la URL allotjada abans de passar-la al titular. [Passos de desplegament](DEPLOYMENT.md)
