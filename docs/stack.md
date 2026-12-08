# Stack & librairies

Versions indicatives d’après `package.json` — en cas de doute, lire le fichier.

| Domaine | Techno | Notes |
|--------|--------|--------|
| App | Next.js 16 (**Pages Router**), React 19 | Port `3001` (`pages/`, pas App Router) |
| API | tRPC 11 + SuperJSON | Routers `server/api/` |
| Validation | Zod 4 | Schemas `src/services/schemas/` |
| ORM / DB | Prisma 6 + PostgreSQL (`pg`) | Client : `generated/prisma` |
| Auth | NextAuth 4 + Prisma adapter | `UserRole` ≠ `PlanRole` |
| UI | PrimeReact 10, PrimeIcons, Tailwind 4 | Pas de design system parallèle |
| Forms | react-hook-form + `@hookform/resolvers` | |
| Data client | TanStack Query (via tRPC) | `trpc.*.useQuery` / `useMutation` |
| DnD | `@dnd-kit/core`, `sortable`, `@dnd-kit/react` | Éditeur CV / modules |
| IA | `@google/generative-ai` (Gemini) | Quotas / crédits **serveur** |
| Paiements | Stripe (Checkout hébergé, webhooks) | `src/services/billing/`, `pages/api/webhooks/stripe.ts` — voir [`billing.md`](./billing.md) |
| PDF export | `PdfProvider` (`fake` \| Browserless) + jobs `PdfJob` | Async ; `PDF_PROVIDER` / `BROWSERLESS_TOKEN` ; page print `/render/cv/[id]` |
| PDF import / preview | `html-to-image`, `pdfjs-dist`, `unpdf`, `@napi-rs/canvas` | Capture d’aperçu, import de CV |
| Storage | `@aws-sdk/client-s3` | Aperçus / PDF (R2 ou S3, repli disque local) |
| Fiche métier | API France Travail ROME 4.0 | `src/services/france-travail/` ; lecture seule, gratuite |
| Email | Resend | |
| Lint / format | Biome 2 | Tabs, double quotes, CRLF, lineWidth 100 |
| Tests | Vitest 4 | `__tests__/` — voir [`testing.md`](./testing.md) |
| Langage | TypeScript 5.9 | `strict` + options strictes du tsconfig |

Variables d’environnement : voir `.env.example` (jamais le `.env`).

## Ne pas introduire sans demande explicite

- Autre UI kit (MUI, shadcn, etc.)
- State global type Redux / Zustand
- ORM alternatif
- ESLint à la place de Biome
- Migration Pages Router → App Router (décision prise : le SEO light tient en Pages Router)
