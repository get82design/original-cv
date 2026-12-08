---
paths:
  - "pages/**/*.tsx"
  - "src/features/**/*.tsx"
  - "src/components/**/*.tsx"
---

# Frontend

Détail (structure, data, formulaires, kit UI) : `docs/frontend.md` · éditeur A4 : `docs/cv-editor.md`.

- `pages/` reste mince : la logique va dans `src/features/*`. Zéro Prisma dans l'UI, types via `@utils/trpc.types`.
- Quotas, débits et ownership : l'UI affiche et appelle tRPC, le serveur décide.
- Erreurs utilisateur en français, via `getClientErrorMessage` (`src/utils/clientError.ts`).
- Admin : `features/admin` + `trpc.admin.*`, rôle ADMIN uniquement.
- **Modales** : donner au `Dialog` une `className` dédiée **et** l'ajouter dans `pages/styles/globals.css` (bloc light `.p-dialog.…` et `html.dark .p-dialog.…`). Les inputs Prime dans la modale ont besoin d'un CSS scoped supplémentaire. Sans cela, le chrome de la modale reste hors thème.
- Biome ne lint ni ne formate le CSS : pas de reformatage massif.
