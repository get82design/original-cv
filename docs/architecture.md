# Architecture

## Règle d’or

```
pages/ (route mince)
  → features/ + components/     UI
    → trpc.*                    client
      → server/api/routers      API mince
        → src/services/*        métier + Prisma
```

Ownership / quotas / débits : **toujours dans les services** (voir [`business-rules.md`](./business-rules.md), [`api-patterns.md`](./api-patterns.md)).

## Dossiers

```
pages/                 # Pages Router : routes, _app, _document (peu de logique)
  admin/               # Back-office (ADMIN)
  modeles/             # Catalogue public + fiche /modeles/[slug] (SEO)
  render/              # Pages d'impression pour Browserless (token HMAC) : cv, vignette
  telecharger/         # Lien de téléchargement d'une impression invité
  api/trpc/            # Handler tRPC
  api/webhooks/        # Stripe (stripe.ts)
  api/cron/            # CRON (Bearer CRON_SECRET) : purge-deleted-accounts
  api/export-data.ts   # Export RGPD
src/
  features/            # Domaines UI : admin, auth, billing, cv-editor, home, models-list, profile
  components/          # UI partagée : input, input-writer, dialog, layout, navBar, legal, seo…
  services/            # Métier + schemas Zod + errors
    admin/ ai/ billing/ commons/ cv/ errors/ france-travail/ mail/ pdf/ profile/
    schemas/ seo/ storage/ user/
  utils/               # Helpers purs (moduleOrder, clientError, birthDate, dates…)
server/
  api/
    routers/           # tRPC mince -> services (un router par ressource)
    helpers/           # assertCvOwnership, assertProfileOwnership, getOwnedProfile…
    trpc.ts            # public / protected / adminProcedure
    root.ts            # AppRouter
    context.ts         # Session / contexte
  auth.ts              # NextAuth
lib/                   # prisma.ts (client app), prismaTest.ts (alias en tests)
utils/                 # Alias @utils : client trpc, trpc.types, hooks légers
prisma/
  schema.prisma        # Prod / dev
  schema.test.prisma   # DB de test (DATABASE_TEST_URL)
  seedDatas/           # Seeds : templates (cv-template/), couleurs, billing, CV exemples
__tests__/             # Miroir services / api / features… (voir testing.md)
generated/prisma/      # Client généré : ne pas éditer à la main
docs/                  # Documentation projet (docs/archive/ = historique, hors règles)
scripts/               # Scripts one-shot (ping Gemini, pdf-to-images, vignettes, smoke Browserless)
public/                # Assets statiques
```

Aliases TS : `@/` → `src/`, `@utils/` → `utils/`, `@server/` → `server/`, `@generated/` → `generated/`.

## Scripts utiles

```bash
npm run dev               # Next :3001
npm run build / start     # Prod locale :3001
npm run check             # Biome lint + format (check:fix pour écrire : fichiers nommés seulement)
npm run test:run          # Vitest une fois (test pour le watch)
npm run test:db           # push du schema de test puis suite
npm run test:coverage
npm run db:generate       # Client Prisma (schema.prisma)
npm run db:migrate        # Migrations dev
npm run db:push / db:studio
npm run db:test:push      # Schema test → Postgres de test
npm run seed              # Reset users / couleurs / billing + upsert templates
npm run seed:templates    # Upsert templates seul
npm run thumbnails        # Vignettes de templates
npm run catalog:templates # Régénère docs/cv-templates-catalog.md depuis les seeds
```

Détail tests / DB de test : [`testing.md`](./testing.md). Style et Biome : [`coding-style.md`](./coding-style.md).
