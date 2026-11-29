# Arquitectura

- Next.js App Router, React, TypeScript estricte i Tailwind. La portada i les pàgines de joc i categoria es prerenderitzen. El cercador i les pantalles de compte es resolen al servidor. Els jocs es carreguen per grup de motors només quan comença la partida.
- `lib/catalog.ts` defineix jocs, categories, URLs i la rotació diària amb tipus compartits. `components/games/` adapta cada motor a inici, pausa, reinici i resultat. `lib/games/` guarda funcions pures i fonts de contingut. React, CSS i SVG cobreixen els motors actuals. Aquesta versió prescindeix de Phaser perquè cap joc necessita simulació gràfica pesada.
- Les rutes angleses i castellanes són publicables per separat. Català, francès, alemany i portuguès són a la configuració de planificació. Es mantenen fora del selector i del sitemap fins que tinguin contingut complet.
- El progrés de convidat és al navegador amb un esquema versionat. L'usuari pot importar els resultats de pràctica i els favorits a Supabase. Les dades importades i els resultats de competició s'emmagatzemen en taules separades.
- Els reptes de pràctica deriven la llavor de la data UTC. Els reptes classificatoris de capitals i futbol reben cinc preguntes del servidor, una a la vegada. PostgreSQL valida l'ordre, l'autor, el temps i l'únic intent diari. La classificació publica un àlies que el jugador ha acceptat mostrar.
- Supabase Auth s'invoca al servidor a través de cookies de sessió. El formulari de comentaris té limitació transaccional. La moderació consulta el rol al servidor i l'RPC desa cada acció en una transacció.
- La PWA desa fitxers públics i permet reobrir offline els jocs de pràctica seleccionats després de carregar-los en línia. Els URL de compte, resultats competitius i API queden fora de la memòria cau.

Els duels asíncrons tenen dues places, codi aleatori i una data UTC. La sala compara els dos resultats classificatoris del dia. Només els participants poden consultar-la. No incorpora xat. El proveïdor Sites serveix una exportació estàtica convidada del catàleg i l'entorn Next.js complet conserva la capa Supabase.
