---
paths:
  - "src/services/billing/**"
  - "src/services/user/**"
  - "src/services/ai/aiBillingService.ts"
  - "src/services/commons/creditCap.ts"
  - "src/services/commons/guestPdf.ts"
  - "src/services/commons/cvSlots.ts"
  - "src/services/admin/adminOrderService.ts"
  - "src/services/admin/adminPromotionService.ts"
  - "src/services/admin/adminRevenueBookService.ts"
  - "src/services/pdf/**"
  - "pages/api/webhooks/**"
  - "server/api/routers/billing.router.ts"
  - "server/api/routers/guest.router.ts"
  - "server/api/routers/pdf.router.ts"
---

# Paiements, crédits, téléchargements

Détail : `docs/billing.md` (Stripe, promos, guest, compta), `docs/business-rules.md` (DL, plans), `docs/ai.md` (crédits IA).

## Invariants

- **Le prix n'est jamais fourni par le client.** Il vient du Price Stripe ou de `promotionService.quote` (prix catalogue relu en base).
- **Webhook idempotent** : une commande ne crédite qu'une fois (`Order.stripeSessionId` unique). Le crédit ou le déblocage se pose à `checkout.session.completed`, après vérification du prix payé.
- **Débit après succès** : télécharger ou appeler l'IA ne débite qu'une fois l'opération réussie (`consumeFreeDownload` / `consumePaidDownload` dans `processJob`, `consumeAndLog` pour l'IA). Vérifier le solde avant (`assertCanPay`), pas de débit si `FAILED`.
- Débit et écriture de trace (`DownloadEvent`, `AiEvent`, `CreditSpend`, `AiResult`) dans la **même transaction**.
- Soldes : `freeDownloadsRemaining` = export avec logo, `downloadCredits` = export sans logo. Jamais sous 0, plafond `MAX_CREDIT_BALANCE` (`creditCap.ts`, seule source). Cadeaux tronqués au plafond, packs payés refusés avant Checkout.
- Remboursement : plancher à 0, jamais de suppression de données (emplacements repris sans descendre sous le nombre de CV).
- Un `returnPath` reçu du client est validé (chemin interne uniquement).
- RGPD : une commande reste après suppression du compte (`userId` null, aucune donnée perso) ; les snapshots invités sont purgés dès le PDF prêt.

## À faire avec un changement ici

- Test dans le même passage (les services de billing ont des tests de référence dans `__tests__/services/billing/`).
- Règle modifiée ou ajoutée : mettre à jour `docs/billing.md`, `docs/business-rules.md` ou `docs/ai.md`, puis retirer la ligne correspondante de `docs/targets.md` si elle devient live.
