---
paths:
  - "server/**/*.ts"
  - "src/services/**/*.ts"
  - "prisma/**/*.prisma"
---

# API, services, Prisma

Détail : `docs/api-patterns.md` · modèle : `docs/data-model.md` · métier : `docs/business-rules.md`.

## Couches

Router mince (`server/api/routers/*.router.ts` : input Zod, procédure, délégation) → service (`src/services/**` : logique, Prisma, quotas, ownership) → schema (`src/services/schemas/*.schema.ts`, Zod 4).

Nouveau domaine : schema → service → router → `server/api/root.ts` → test.

## Auth et ownership

- Procédures : `publicProcedure`, `protectedProcedure`, `adminProcedure` (`server/api/trpc.ts`). `UserRole` ≠ `PlanRole`.
- Toujours dériver l'utilisateur de `ctx.session.user.id`. Ne jamais faire confiance à un `userId` venu du client.
- Ownership : `assertCvOwnership`, `assertProfileOwnership`, `getOwnedProfile` (`server/api/helpers`), avant d'agir.
- Quotas, débits et crédits se décident dans le service, jamais dans l'UI.
- Procédure publique qui coûte (Stripe, envoi d'email, IA) : prévoir un rate-limit, comme `guest.createCheckout` (`src/services/commons/rateLimit.ts`, en mémoire).

## Erreurs

- Lever `NotFoundError`, `ForbiddenError`, `ValidationError`, `ConflictError`, `AuthenticationError`, `TooManyRequestsError` (`src/services/errors`). Le middleware les mappe en `TRPCError`.
- Message utilisateur en français, code technique en EN. Pas de stack ni de secret renvoyés au client.

## Prisma

- Client : `lib/prisma.ts` → `generated/prisma` (jamais édité à la main). Après un changement de schema : `npm run db:generate`, puis `db:migrate` si besoin.
- Noms générés : `prisma.cV`, `prisma.cVTemplate`, `prisma.cVModule` — pas `prisma.cv`.
- Le schema de test (`prisma/schema.test.prisma`) doit rester aligné avec `schema.prisma`.
- Profile = vivier, CV = instance : ne pas les fusionner, ne synchroniser que par un flux explicite.
- Aperçus et PDF : stockage fichier / S3 (`src/services/storage/`), jamais de data URL persistée en base.
- Un service garde la forme `export class FooService` + `export const fooService = new FooService()`.
