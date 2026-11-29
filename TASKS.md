# Tasques

## Implementades i verificades al núvol

- [x] Git independent amb commits descriptius, lockfile i comprovacions per GitHub Actions.
- [x] Trenta jocs de pràctica, sis categories, cinc reptes UTC, cerca i pressupost d'imatges.
- [x] Progrés local amb favorits, resultats, ratxes i jocs recents. Disseny mòbil, anglès i castellà.
- [x] RLS, validació server-side, rànquings de capitals i futbol, duels privats i moderació d'informes.
- [x] Registre, confirmació, recuperació, sessió, actualització de perfil, importació de favorits, exportació i eliminació amb dades de prova.
- [x] Build estàtic convidat publicat com a previsualització privada. Cap contractació.

## Implementades parcialment

- [ ] PWA. La instal·lació i l'offline es proveeixen per a un subconjunt de jocs. Cal provar la instal·lació als dispositius físics.
- [ ] Competitiu. Dos tipus classificatoris i duels asíncrons. Pendents altres jocs, rànquing entre amics, connexió en directe, tornejos i detecció avançada d'abús.
- [ ] Administració. Moderació i auditoria disponibles. Pendents editor de jocs i preguntes, traduccions, planificació i panell d'analítica.
- [ ] Comptes. Importació explícita de progrés. Pendent sincronització automàtica entre dispositius, correu de producció i prova d'OAuth de Google.
- [ ] SEO i monetització. Metadata, sitemap i verificació d'AdSense preparats. Pendents CMP certificada, GA4, Search Console, ubicacions publicitàries i H5 autoritzat.

## Pendents

- [ ] Completar català, francès, alemany i portuguès. Ampliar i validar trajectòries de futbol, vocabularis i les preguntes.
- [ ] Afegir proves de càrrega, monitorització, auditoria externa de seguretat i Core Web Vitals de camp.
- [ ] Revisar nom i disponibilitat de marca abans de qualsevol registre, adquirir el domini només amb autorització i completar els textos legals amb dades reals.
- [ ] Obtenir consentiment per a producció i, en un pas posterior, per a enviar a revisió d'AdSense.

## Bloquejos externs i punt de continuació

1. Comprova si `jcollAI/kivorra-arcade` existeix i és privat. Quan el propietari confirmi que l'aplicació de GitHub hi té accés, afegeix l'origen a la còpia Git, envia els commits i comprova les Actions.
2. Provisiona una base aïllada quan es disposi d'una plaça gratuïta confirmada o d'una altra organització autoritzada. Evita tocar projectes existents. Aplica les dues migracions i prova Auth, RLS, rànquings i duels amb les URLs del desplegament.
3. Connecta un proveïdor de previsualització gratuït amb execució de Next.js i Supabase. Conserva la previsualització privada de pràctica mentre es verifica la versió connectada. No promocionis la branca de proves.
