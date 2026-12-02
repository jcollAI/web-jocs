# Kivorra Arcade

Arcade web bilingüe amb 30 jocs de pràctica, cinc reptes diaris UTC i un mode competitiu per a futbol i capitals. El nom és provisional. La portada identifica la seva selecció editorial.

## Desenvolupament

Cal Node 22 o superior i npm. La configuració sense credencials permet jugar com a convidat.

```sh
npm ci
npm run dev
```

Obre `http://localhost:3000/en` en el mateix entorn on s'executa el servidor. Per provar comptes, classificacions i moderació, configura un projecte Neon dedicat amb Auth seguint [DEPLOYMENT.md](DEPLOYMENT.md). `.env.example` enumera les variables.

## Verificació

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
npm audit --omit=dev
```

Els resultats i les limitacions són a [TESTING.md](TESTING.md). Consulta [PROGRESS.md](PROGRESS.md), [TASKS.md](TASKS.md) i [ROADMAP.md](ROADMAP.md) per reprendre el projecte.

## Catàleg i previsualització

La previsualització privada de Codex Sites conté els jocs com a convidat. [Obre Kivorra](https://kivorra-arcade-preview.joancoll2007.chatgpt.site)

- [Catàleg de 30 jocs](docs/CATALOG.md)
- [Identitat i 15 noms](docs/BRAND.md)
- [Recerca de mercat](docs/MARKET.md)
- [Arquitectura](ARCHITECTURE.md)
- [Costos per escenari](COSTS.md)
