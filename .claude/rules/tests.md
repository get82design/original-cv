---
paths:
  - "__tests__/**"
  - "vitest.config.ts"
---

# Tests

Détail (stack, arborescence miroir, factories, priorités) : `docs/testing.md`.

- Toujours `DATABASE_TEST_URL` + `prisma/schema.test.prisma`. Ne jamais pointer la DB de dev ou de prod.
- La suite est sérialisée (`maxWorkers: 1`, `isolate: false`) car la DB est vidée avant chaque test : ne pas la paralléliser.
- Seuls les fichiers `*.test.ts` sont collectés (pas de `.tsx`).
- Réutiliser les factories `__tests__/utils/create-test-*.ts` au lieu de créer user, CV ou template à la main.
- Messages d'erreur contractuels assertés en français, alignés sur les services.
- Pas de test E2E d'UI (PrimeReact, DnD) sans demande explicite.
