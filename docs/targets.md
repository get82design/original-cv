# Cibles produit

Intentions **non garanties par le code** (principalement V4 : abonnements, crédits mensuels, CV en ligne). Ne pas les implémenter ni les affirmer comme déjà vraies sans accord et sans relire le code. Le comportement actuel est dans [`business-rules.md`](./business-rules.md), [`billing.md`](./billing.md) et [`ai.md`](./ai.md). Pricing long format : [`readme.md`](../readme.md).

Ne pas implémenter / affirmer comme déjà vrai sans re-vérifier :

| Cible | Statut typique |
|-------|----------------|
| Abo actif (`plan !== FREE` + `subscriptionEnd > now`) → DL sans logo inclus, sans débit de crédit, dans la limite du plafond journalier. Jamais « illimité » (`readme` 4.5) | **V4** ; débit DL actuel = crédits |
| Crédits mensuels d'abonnement (inclus + offerts : Standard 6 + 2, Premium 10 + 4, Premium Plus 20 + 6) : stock **distinct** de `downloadCredits` / `freeDownloadsRemaining` (nouveaux champs : 2 compteurs + début de cycle) ; remis à la valeur de la formule à chaque cycle **calé sur la date de souscription** tant que l'abo est actif (pas de report, inclus comme offerts), 0 à l'expiration ; prélevés **en priorité** avant les crédits achetés ; jamais touchés par `charge.refunded` | **V4** |
| Renommage `PREMIUM_PLUS_IA` → `PREMIUM_PLUS` (migration Prisma) ; **abandon** du plafond 30 req/mois et du CRON de reset : l'IA passe par les crédits mensuels | **V4** |
| Webhooks Stripe pour les abonnements | Packs, unlock template, emplacement et guest sont **live** (voir `billing.md`) ; abos **V4** |
| Abonnement payé en une fois (1, 3 ou 6 mois ; −10 % / −25 % ; sans reconduction auto) → `subscriptionEnd = now + durée` ; aucune formule ne donne d'accès libre aux templates premium — grille : `readme` 4.2 | **V4** — paiement Checkout unique, comme les packs |
| Cadeau emplacements à l'ouverture d'un abo : `maxCvs` porté à la cible (1 mois : Standard 1, Premium 2, Plus 2 ; 3–6 mois : Standard 2, Premium 2, Plus 3) **à vie** ; + 2 `downloadCredits` par emplacement déjà possédé au-delà du premier ; one-shot **par formule** (grant `@@unique([userId, reason])` recommandé) | **V4** |
| Jeton template offert : Premium / Plus engagés 3–6 mois → 1 jeton **par abonnement**, valable jusqu'à `subscriptionEnd` ; utilisé au download d'un premium non débloqué → `UnlockedTemplate` (`GIFT`) **à vie** | **V4** |
| Remboursement intégral d'un abo : aucun remboursement en argent des cadeaux, mais reprise maximale sans suppression de données — `plan` → `FREE` + crédits mensuels à 0 ; emplacements offerts repris avec `maxCvs >= cvCount` ; crédits de compensation repris (plancher 0) ; jeton non utilisé annulé ; `UnlockedTemplate` obtenu par jeton retiré ; grant one-shot annulé (re-cadeau possible plus tard). Remboursement partiel : rien de repris | **V4** |
| CV en ligne réservé aux abonnés (toutes formules) ; bonus par formule (URL perso, QR perso, boutons…) à définir | **V4** |
| Nouveaux headers, compositions inédites, image de fond **exclusifs** aux templates premium | **V3** — socle de gating **live** (deuxième police) ; ces options restent à développer puis à ajouter à `premiumOptions.ts` |
| Tracker candidatures | Parking — après que l’app vive |

Quand une cible est codée : la monter dans les sections live et retirer / réduire ici.
