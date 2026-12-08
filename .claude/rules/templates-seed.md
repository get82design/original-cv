---
paths:
  - "prisma/seedDatas/**"
  - "docs/cv-templates-catalog.md"
  - "docs/cv-layout-config.md"
---

# Seeds de templates CV

Inventaire (généré, ne pas éditer à la main hors colonne « Notes ») : `docs/cv-templates-catalog.md` · layout et headers : `docs/cv-layout-config.md`.

## `variant` (sections `One` / `Two`)

Dans `defineTemplate` → `buildComponents` : `1` → `Section*One`, `2` → `Section*Two`.

| `variant` | Usage |
|-----------|-------|
| `1` | **Tous** les 2 colonnes (`TwoColumnSideBar`, `TwoColumnCenter`), et le 1 colonne avec sections One |
| `2` | **Uniquement** `OneColumnModel` (jamais sur 2 colonnes) |

## Garde-fous

- Coupler `sectionHeader` et `headerPlacement` : mono → `top` ou `sidebar`, split → `split`.
- Tokens : `defineTokens(mergeTokenOverrides(headerXTokenDefaults, …))`, avec le même `headerX` que `sectionHeader`.
- Le seed fait un **upsert** par nom : il ne réécrit jamais les champs commerciaux (`priceCents`, `stripePriceId`, `unlockGifts`, `isActive`…). Ne pas casser cette propriété.
- Nouveau template :
  - nom = grande ville d'Amérique latine ou d'Afrique, absente de `cv-template/index.ts` (Paris est réservé à un futur template phare) ;
  - l'ajouter à `templateStyleCategories.ts` (sinon le seed lève une erreur) et au test de comptage `__tests__/seedDatas/templateStyleCategories.test.ts` ;
  - s'il est premium, l'ajouter à `PREMIUM_SEED_TEMPLATE_NAMES` ;
  - régénérer l'inventaire avec `npm run catalog:templates` (le test `templateCatalogDoc.test.ts` échoue sinon), rédiger la colonne « Notes » du nouveau template, puis `npm run seed:templates`.
