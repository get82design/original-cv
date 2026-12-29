# Documentation projet

Détails techniques et métier. L'agent (Claude Code) charge `CLAUDE.md` en permanence et les règles de [`.claude/rules/`](../.claude/rules/) selon les fichiers touchés ; il ouvre ces docs au besoin.

| Doc | Contenu |
|-----|---------|
| [stack.md](./stack.md) | Librairies, versions, interdits |
| [architecture.md](./architecture.md) | Dossiers, couches, scripts |
| [business-rules.md](./business-rules.md) | Plans, DL, templates, RGPD (comportement live) |
| [ai.md](./ai.md) | IA : quotas d’import, crédits, résultats conservés |
| [billing.md](./billing.md) | Stripe, promotions, impression invité, livre des recettes |
| [targets.md](./targets.md) | Cibles produit non codées (abonnements, V4) |
| [data-model.md](./data-model.md) | Profile / CV / modules, modèles Prisma |
| [api-patterns.md](./api-patterns.md) | tRPC, services, schemas, erreurs |
| [cv-editor.md](./cv-editor.md) | A4, pagination, DnD, templates UI |
| [cv-layout-config.md](./cv-layout-config.md) | `pageLayout`, `headerPlacement`, headers (effets vérifiés) |
| [cv-templates-catalog.md](./cv-templates-catalog.md) | Inventaire des seeds + convention typo |
| [frontend.md](./frontend.md) | PrimeReact, RHF, modales, admin, profil |
| [testing.md](./testing.md) | Vitest, miroir, DB de test |
| [coding-style.md](./coding-style.md) | Style TS / React, Biome, anti-patterns |
| [recette.md](./recette.md) | Recette manuelle page par page : testé, à corriger |
| [archive/](./archive/README.md) | Documents terminés (roadmap V1, plans), hors règles |

Vision et pricing long format : [`readme.md`](../readme.md) · backlog par version : [`TODO.md`](../TODO.md).

## Où mettre une information

- **Comportement live** → `business-rules.md`, `billing.md` ou `ai.md`. Une cible non codée va dans `targets.md` ; quand elle est codée, la monter dans le doc live et la retirer de `targets.md`.
- **Garde-fou actionnable** (« ne pas faire X ») → `CLAUDE.md` si valable partout, sinon la règle de zone dans `.claude/rules/`. Pas de doublon : une règle renvoie vers la doc, elle ne la recopie pas.
- **Plan terminé** → `archive/`.
