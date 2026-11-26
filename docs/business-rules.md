# Règles métiers

À faire respecter **côté serveur** (services / routers). L’UI affiche et appelle tRPC ; elle ne débite pas seule.

- Pricing / vision long format : [`readme.md`](../readme.md)
- Modèle (User, grants, events) : [`data-model.md`](./data-model.md)

**Convention de ce doc** : sections principales = **comportement live** (code). Une section finale liste les **cibles produit** pas encore (ou partiellement) codées — ne pas les traiter comme des invariants serveur.

## Plans & rôles

| Enum | Valeurs | Rôle |
|------|---------|------|
| `PlanRole` | `FREE` \| `STANDARD` \| `PREMIUM` \| `PREMIUM_PLUS_IA` | Offre / abonnement |
| `UserRole` | `USER` \| `ADMIN` | Accès applicatif — **indépendant** du plan |

- Admin : `adminProcedure` (`server/api/trpc.ts`) — pas de confusion avec un plan premium.
- Champs User liés : `plan`, `subscriptionEnd`, `customerId` (client Stripe, créé au premier Checkout), `maxCvs`, crédits DL, `iaRequestsUsed` / `lastIaReset`.
- V1 : le **pay-per-use** (crédits DL + IA facturée) est le chemin principal. L’UI admin abo est encore partiellement gelée — ne pas inventer de règle de DL abonné sans la lire dans le service.

## Stockage CV

- Quota : limite effective = `user.maxCvs` (base, défaut `1`) + `user.extraStorageSlots` (emplacements achetés, défaut `0`) — helper `cvLimit` (`services/commons/cvSlots.ts`)
- Avant création / save créateur : `userService.canCreateCv` → `cvCount < cvLimit(user)`
- Services : `cvService` / `cvSaveService` s’appuient sur ce check

## Téléchargements PDF (live)

Deux stocks distincts sur `User` :

| Champ | Usage |
|-------|--------|
| `freeDownloadsRemaining` | Export **avec logo** (gratuit / cadeaux) |
| `downloadCredits` | Export **sans logo** (payant / packs) |

Flux serveur (**async** via `pdfJobService` + tRPC `pdf.start` / `pdf.status`) :

- UI : `pdf.start` → poll `pdf.status` → téléchargement fichier quand `READY`
- Job `PdfJob` : `PENDING` → `RUNNING` → `READY` \| `FAILED` ; **un seul job actif** (`PENDING`/`RUNNING`) par `(userId, cvId)`
- Asserts au **start** : CV owned + sauvegardé, solde, premium unlock, plafond 3/24 h
- Débit **après succès** seulement (`consumeFreeDownload` / `consumePaidDownload` dans `processJob`) — pas de débit si `FAILED`
- Provider : `PDF_PROVIDER=fake` (défaut) ou `browserless` + `BROWSERLESS_TOKEN` ; page print `/render/cv/[cvId]` (token HMAC) pour Browserless
- Statut UI soldes : `getDownloadStatus` (optionnel `cvId` → garde-fous)
- Débit free : `consumeFreeDownload` → `-1 freeDownloadsRemaining` + `DownloadEvent` (`WITH_LOGO`)
- Débit paid : `consumePaidDownload` → `-1 downloadCredits` + `DownloadEvent` (`WITHOUT_LOGO`)
- Avant débit : `templateAccessService.assertCanDownloadTemplate` si template premium
- Garde-fous (`downloadGuards.ts`, si `cvId`) :
  - Modale client si dernier DL du CV &lt; 10 min (`recentDownloadWarn`)
  - Plafond serveur **3 DL / 24 h / CV** (`assertCvDailyDownloadLimit`)

### Cadeaux (`DownloadGrant`)

- One-shot : `@@unique([userId, reason])` — pas de double cadeau
- Raisons code : `PROFILE_CREATED` \| `TEMPLATE_PURCHASED` \| `FIRST_CV_SAVED`
- API : `userService.grantFreeDownload(userId, reason, amount?)`

### Packs de crédits (Stripe)

- Catalogue admin `CreditPack` : `priceCents` = affichage ; le montant encaissé est le Price Stripe (`stripePriceId`).
- Achat compte connecté : Checkout hébergé. Une commande `Order` est créée à l’ouverture (`PENDING`). `checkout.session.completed` la passe en `PAID`, fige `amount_total`, et crédite `downloadCredits` et, s’il y en a, `freeDownloadsRemaining`, une seule fois (`Order.stripeSessionId` unique).
- **Plafond de solde** : `MAX_CREDIT_BALANCE` (50, `src/services/commons/creditCap.ts`, seule source) s'applique **séparément** à `downloadCredits` et `freeDownloadsRemaining`. Achat d'un pack : `assertPackFitsCap` **refuse avant Checkout** (les deux soldes + le pack entier) avec un message FR explicite ; un pack payé n'est jamais tronqué au webhook. Cadeaux (`unlockGifts`, `grantFreeDownload`, déblocage multiple) : **tronqués** au plafond (`clampGifts` / `clampGrant`), sans jamais retirer de crédits ; `Order.downloadCredits` / `freeDownloads` et `DownloadGrant.amount` stockent le montant **réellement accordé** (le remboursement ne reprend que cela). Hors plafond : ajustement manuel en admin, remboursements, crédits d'abonnement V4 (stock distinct).
- Session expirée ou paiement asynchrone échoué : `EXPIRED` seulement si la commande est encore `PENDING` (pas de crédit). Un refus de carte dans Checkout ne change pas le statut : la session reste ouverte.
- Remboursement : pas d’action dans l’admin (Dashboard Stripe). Webhook `charge.refunded`. Intégral → `REFUNDED` et reprise des crédits encore disponibles (plancher 0, une seule fois ; l’écart déjà consommé est noté sur la commande). Partiel → `PARTIALLY_REFUNDED` et montant, sans toucher au solde.
- Suppression de compte : `Order.userId` en `SetNull` (la vente reste dans le CA ; la liste affiche « Anonyme »).
- Admin : liste `/admin/orders`. Dashboard : CA net = commandes payées sur la période (`paidAt`, y compris remboursées) moins leurs remboursements. `PENDING` et `EXPIRED` ne comptent pas. Écart vs la fenêtre précédente (comme les autres cartes) ; `null` si période = toujours. Une hausse des remboursements est une alerte.

### Micro-achat emplacement CV (Stripe, 3 €)

- Compte connecté, paiement unique, **1 emplacement par achat** (cumulable) : `user.extraStorageSlots += 1`, **à vie** (indépendant de `maxCvs`, donc des cadeaux d’abo et de `plan`).
- Offre : réglages `AppSetting` (`cvSlot.priceCents`, `cvSlot.stripePriceId`, `cvSlot.costPaidCredits`, `cvSlot.costFreeCredits`) modifiables en admin (`/admin/billing`, section « Micro achat », carte « Emplacement CV »). € et Price : repli sur l’env (`CV_SLOT_PRICE_CENTS`, `STRIPE_CV_SLOT_PRICE_ID`) puis 300 c. Coûts en crédits : base uniquement, vide = option non proposée.
- Achat en crédits : `billing.buyCvSlotWithCredits` (`choice: free | paid`) → `cvSlotCreditService` débite `freeDownloadsRemaining` ou `downloadCredits` (garde `gte` sur le solde, pas de passage sous 0) et ajoute 1 slot dans la même transaction. Pas de commande ni de remboursement associé.
- Suivi des dépenses de crédits : chaque achat en crédits (slot ci-dessus, déblocage d’un template en crédits) écrit une ligne `CreditSpend` (`kind` `CV_SLOT` \| `TEMPLATE_UNLOCK`, `method` `PAID` \| `FREE`, `creditsSpent`, `label` en snapshot) dans la même transaction que le débit. Les usages IA restent dans `AiEvent`. Admin : `/admin/credit-spends` (période, type, solde débité, email ; totaux par type). Seuls les achats faits depuis ce suivi sont listés (pas d’historique rétroactif). Sans Price Stripe, l’achat est fermé ; le montant encaissé est celui du Price (le prix saisi ne sert qu’à l’affichage). Lecture : `getCvSlotOffer` (`services/commons/cvSlots.ts`).
- Checkout : `billing.createCvSlotCheckout` (`returnPath?` validé comme l’unlock, défaut `/profile`) ; `billing.getCvSlotOffer` pour l’affichage. Commande `Order` `kind = CV_SLOT`, `cvSlots = 1`, metadata session `cvSlot: "1"`.
- Webhook `checkout.session.completed` (metadata `cvSlot`) : vérifie que le prix payé = `STRIPE_CV_SLOT_PRICE_ID`, puis `Order` → `PAID` + `extraStorageSlots` incrémenté dans une transaction. Idempotent par `stripeSessionId`.
- Remboursement intégral : emplacement repris **sans jamais descendre sous le nombre de CV existants** (aucune suppression de données) ; `Order.slotsReclaimed` garde ce qui a été repris. Partiel : statut et montant seulement.
- UI : bouton « Acheter un emplacement (3 €) » dans `DialogCvLimitReached`, retour sur `/profile` (le brouillon d’un nouveau CV n’est pas conservé).

### Unlock d’un template premium en € (Stripe)

- Compte connecté uniquement, **prix unique** (pas de prix visiteur différent). Guest plus tard : prix normal, impression unique, **sans crédit ni cadeau** — produit distinct (pas d’`UnlockedTemplate`).
- Catalogue : `CVTemplate.priceCents` = affichage ; le montant encaissé est le Price Stripe (`CVTemplate.stripePriceId`). Vendable = actif + premium + `priceCents > 0` + `stripePriceId`.
- Checkout : `billing.createTemplateUnlockCheckout` (`templateId`, `returnPath?` = chemin interne validé par regex, défaut `/modeles/[slug]`). Refus si déjà débloqué (`TEMPLATE_ALREADY_UNLOCKED`). Commande `Order` `kind = TEMPLATE_UNLOCK`, `templateId` en snapshot, cadeaux (`unlockGifts`) figés sur la commande.
- Webhook `checkout.session.completed` (metadata `templateId`) : vérifie que le prix payé = `stripePriceId`, puis dans une transaction : `Order` → `PAID`, `UnlockedTemplate` (`STRIPE`), `downloadCredits` / `freeDownloadsRemaining` + `DownloadGrant` (`TEMPLATE_UNLOCK:<templateId>`). Idempotent par `stripeSessionId`. Déjà débloqué (cadeau admin, double achat) : commande payée, aucun cadeau redonné.
- Remboursement intégral : l’`UnlockedTemplate` de méthode `STRIPE` est supprimé et les cadeaux encore disponibles repris (plancher 0). Un unlock `GIFT` / `CREDITS` préexistant n’est jamais retiré. Partiel : statut et montant seulement.

### Impression unique sans compte (Stripe, guest)

- Visiteur non connecté : éditeur complet, brouillon en localStorage (`guestCvDraft`, photo comprise si data URL compressée ≤ 400 000 car.), **pas d'IA**, pas de sauvegarde. Le téléchargement est un achat unique : PDF **sans logo**, **sans crédit ni cadeau**, pas d'`UnlockedTemplate`.
- Prix : template premium = son `priceCents` + `stripePriceId` (prix du catalogue) ; template gratuit = réglages `AppSetting` `guestPdf.priceCents` / `guestPdf.stripePriceId` (repli env `GUEST_PDF_PRICE_CENTS`, `STRIPE_GUEST_PDF_PRICE_ID`, défaut 3,99 € sans Price), modifiables en admin (`/admin/billing`, Micro achat, carte « Impression sans compte »). Sans Price, achat fermé (`resolveGuestPdfOffer`, `services/commons/guestPdf.ts`).
- Checkout : `guest.createCheckout` (public, rate-limit 5 / h / IP, en mémoire). Le serveur valide le CV (`cvSaveSchema`, snapshot ≤ 1,5 Mo, photo ≤ 400 000 car., template actif, options premium contrôlées) et **fige le snapshot** dans `GuestPdfPurchase` avant de payer : pas de modification entre paiement et PDF. `Order` `kind = GUEST_PDF`, `userId` null, metadata session `guestToken`.
- Webhook (`guestToken`) : vérifie le prix payé, `Order` → `PAID` (+ `customerEmail` saisi dans Checkout), puis génération Browserless **après paiement confirmé seulement** (`guestPdfService.processPurchase`, token d'impression `guest: true`, page `/render/cv/[id]` lit le snapshot). Idempotent par `stripeSessionId`.
- PDF stocké sous `guest/<downloadToken>.pdf`, snapshot **purgé** dès le PDF prêt (RGPD). Lien `/telecharger/<token>` (aussi envoyé par email), valable 30 jours (`expiresAt`). Échec de génération : relance gratuite (`guest.retry`) tant que le snapshot existe.
- Remboursement intégral : `REFUNDED`, fichier et snapshot supprimés, le lien ne livre plus rien. Partiel : statut et montant seulement.
- Pas encore fait : purge planifiée des achats expirés ; rattachement d'une commande guest à un compte par email.

### Promotions (Stripe, côté serveur)

- Trois niveaux, un modèle `Promotion` (`scope`) : **`ITEM`** (un pack, un template premium ou l'emplacement CV), **`SITE`** (tout le catalogue payant, ou un type d'article), **`CODE`** (saisi au paiement, périmètre libre : tout le catalogue, un type ou un article). Remise en % (1–100) ou en montant fixe (centimes). Périmètre : `targetKind` + `targetId` (null = tous).
- **Jamais un prix calculé par le client** : l'UI envoie seulement l'article et le `code` saisi. Le prix catalogue est relu en base, puis `promotionService.quote` calcule le prix final (`promotionPricing.computePrice`, fonction pure).
- **Pas de cumul** : une seule promo par commande, la plus avantageuse entre la meilleure promo automatique (`ITEM` / `SITE`, article et site ne s'additionnent pas) et le code. À remise égale l'automatique gagne : le code n'est alors pas consommé (`codeIgnored`, info affichée au client).
- **Plancher** : le prix final ne descend jamais sous 0,50 € (minimum Stripe EUR) ; la remise est bornée en conséquence.
- Une promo est applicable si elle est active, dans ses dates (début inclus, fin exclue) et sous ses plafonds. Une promo automatique au plafond est ignorée sans bruit ; un **code** invalide lève une erreur : « Code promo invalide ou expiré » (même message pour inconnu / désactivé / hors dates), « Ce code ne s'applique pas à cet article », « Ce code n'est plus disponible » (plafond global), « Vous avez déjà utilisé ce code » (plafond par compte).
- **Plafonds** (`maxRedemptions` global, `maxPerUser` par compte) : comptés sur les commandes `PENDING`, `PAID` et `PARTIALLY_REFUNDED` portant le `promotionId`. `EXPIRED` et **`REFUNDED` (remboursement intégral) libèrent la place** ; un remboursement partiel la conserve. À la création de la commande, un verrou advisory par promo (`promotionService.reserve`) revérifie les plafonds dans la même transaction : deux Checkouts simultanés ne dépassent pas un plafond.
- **Stripe** : le Price d'origine reste sur la ligne du Checkout (la vérification `paidPriceId` du webhook est inchangée). La remise passe par un **coupon éphémère** du montant exact (`amount_off`, `duration: once`, `max_redemptions: 1`) créé au Checkout. Pas de Promotion Code Stripe (plafond par compte et prix barré non gérés).
- **Trace sur `Order`** : `amountCents` = prix payé (`amount_total` une fois payé), `listAmountCents` = prix catalogue, `discountCents`, `promotionId` (`SetNull` si la promo est supprimée). Le CA du dashboard reste le prix réellement encaissé.
- **Refund** : inchangé, Dashboard Stripe + webhook `charge.refunded`. Les crédits repris sont ceux de la commande (la promo n'a pas modifié ce que l'utilisateur a reçu) ; seul le plafond est libéré (voir ci-dessus).
- **Hors périmètre** : l'impression invité (`GUEST_PDF`) n'a **aucun code** (pas de compte pour le plafond par compte) et n'est pas encore couverte par les promos automatiques. L'achat d'emplacement CV n'a pas de champ code dans l'UI (promos automatiques seulement).
- **Affichage** : `billing.quotePrice` (article) et `billing.quotePacks` (packs) renvoient prix catalogue / final / libellé pour **ce compte** ; sans session la fiche template affiche le prix catalogue. Les autres entrées d'achat d'un template (éditeur, profil) affichent encore le prix catalogue : le Checkout facture bien le prix promo.
- **Admin** : `/admin/promotions` (créer, modifier, activer / désactiver ; pas de suppression, l'historique reste rattaché aux commandes). Stats par promo : utilisations (vs plafond), commandes payées, remise accordée, encaissé. Le type (`scope`) ne change pas après création ; un code est en majuscules (`[A-Z0-9_-]{3,40}`), unique.

### Templates premium au téléchargement

- Création / édition d’un CV sur template premium **actif** : autorisée
- **Download** d’un premium sans `UnlockedTemplate` : refusé (`PREMIUM_LOCKED`)
- Détail règles catalogue : `src/services/commons/templateAccess.ts` + `templateAccessService`

### Templates premium au seed

- Seedés premium : **Valencia**, **Seville**, **Rome** (`PREMIUM_SEED_TEMPLATE_NAMES`). Le seed pose `isPremium` seulement : `priceCents`, `stripePriceId` (et `unlockGifts`) se posent en admin — sans eux, non vendables.
- Le seed **upsert** les templates par nom (`seedCvTemplates`, `prisma/seedDatas/seed.templates.ts`) : il rafraîchit structure, styles, slug et catégorie, et ne réécrit **jamais** les champs commerciaux (`priceCents`, `priceCredits`, `stripePriceId`, `capabilities`, `unlockGifts`, `isActive`, `isFeatured`, `sortOrder`). Un re-seed ne remet donc plus les prix à zéro. `isPremium` est posé à `true` pour les premium du seed, jamais retiré.
- Un template retiré du seed est supprimé seulement si aucun CV ni déblocage ne le référence ; sinon il est conservé (log du seed).
- `npm run seed:templates` : upsert des templates seul (sans toucher aux utilisateurs, couleurs ni billing) ; `npm run seed` : reset utilisateurs / couleurs / billing + même upsert.

### Options premium (gating)

Certaines options de mise en page sont réservées aux templates premium. Source : `src/services/commons/premiumOptions.ts` (fonctions pures).

- Capabilities d’un template : gratuit → aucune ; premium avec `capabilities = null` → toutes les options premium ; premium avec une liste → seulement celles de la liste ; valeur illisible → aucune (refus par défaut).
- Admin : `/admin/templates` édite les capabilities (case « Toutes » = `null`, sinon une case par option ; liste vide = aucune). Sans effet sur un template gratuit. `adminTemplateService.updateCatalog` valide les clés (`ValidationError` sinon) ; lecture tolérante via `parseStoredCapabilities`.
- Options actuelles : `secondaryFont` (deuxième police, cibles nom / sous-titre / titres de sections ; catalogue `SECONDARY_FONT_CATALOG`). Décoration des titres : **non** premium.
- Serveur (source de vérité) : `templateAccessService.assertLayoutAllowed(templateId, layoutGeneral)` → `ForbiddenError` `OPTION_PREMIUM_LOCKED`.
  - **Save** (`cvSaveService`) : contrôle le `layoutGeneral` envoyé, ou celui déjà stocké si le client ne le renvoie pas (changement de template).
  - **Download** (`pdfJobService.start`) : contrôle le layout stocké du CV, après `assertCanDownloadTemplate`.
- Éditeur : `GeneralSecondaryFont` (cadenas si non autorisé) ; `switchTemplate` retire les options interdites (`stripLockedOptions`). Ce n’est qu’un confort : le serveur refuse de toute façon.
- **Décisions V3 (2026-10)** : un header premium reste **lié à un template premium** (pas d'option « header premium » sur un template gratuit). Les **décors** (`layout.decor`, triangles, traits, fonds) ne sont **pas** une option premium : ils font partie du template, donc de sa valeur (téléchargement verrouillé). Le choix d'un fond par l'utilisateur, sur 2-3 templates seulement, viendra plus tard et sera validé côté serveur. Si une option exclusive devient nécessaire, l'ajouter au catalogue `premiumOptions.ts` (clé + détecteur + nettoyage).

## IA (live)

Features (`AiFeature`) : `IMPORT_CV` \| `REVIEW_CV` \| `REWRITE_SECTION` \| `COVER_LETTER` \| `MATCH_JOB` \| `MATCH_ROME_FICHE`

### Import CV (`IMPORT_CV`)

- Pas de débit `AiFeaturePrice` — quotas fenêtres glissantes (`src/services/ai/cvImportQuota.ts`) :

| Fenêtre | Max |
|---------|-----|
| 24 h | 2 |
| 7 j | 5 |
| 30 j | 10 |

- Check **avant** Gemini : `assertCvImportQuota` ; succès → log `AiEvent` (`IMPORT_CV`)

### Features facturées (crédits)

- `REVIEW_CV`, `REWRITE_SECTION`, `COVER_LETTER`, `MATCH_JOB`, `MATCH_ROME_FICHE` via `aiBillingService`
- Fiche métier ROME (lecture seule, autocomplete + fiche) : gratuit, API France Travail — pas de débit crédits
- Comparaison CV ↔ fiche ROME : `MATCH_ROME_FICHE` (crédits, même logique free/paid que match-job)
- Tarifs DB : `AiFeaturePrice` (`costFree` / `costPaid`, null = option absente)
- Paiement : `AiPaymentMethod` `FREE` → consomme `freeDownloadsRemaining` ; `PAID` → `downloadCredits`
- Pattern : `assertCanPay` **avant** l’appel ; `consumeAndLog` **après** succès (re-check solde + `AiEvent` + incrément `iaRequestsUsed`)
- **Jamais** débiter uniquement côté client

### Résultats IA conservés (`AiResult`)

- Chaque sortie des 5 features payantes est conservée pour que l’utilisateur la revoie (onglet IA de l’éditeur, rechargé à l’ouverture du CV). Pas de re-génération ni de débit à la relecture.
- Écrite **côté serveur dans la même transaction que le débit** (`consumeAndLog({ result })` → `aiResultService.createInTx`) : payé ⇒ conservé, jamais écrit par le client. `payload` validé par `aiResult.schema` (une ligne dont la forme a changé est ignorée à la lecture).
- Rattachée à un **CV** (`cvId`, ownership vérifié **avant** l’appel Gemini). CV pas encore enregistré : `cvId` null, puis `ai.attachResults` au premier enregistrement.
- Rétention : plafond **50 résultats par CV** (les plus anciens sont supprimés à l’écriture) + suppression unitaire / « Tout effacer ». Supprimés avec le CV et avec le compte (cascade), inclus dans l’export RGPD (`aiResults`).
- Reformulation : conservée **à la génération** ; `appliedAt` posé à l’application au CV (aperçu rouvert en lecture seule une fois appliquée, sinon encore applicable). Affichage « Générée le … ».
- Distinct de `AiEvent` (journal de stats sans contenu, `userId` null après purge).

### Compteur IA user

- `iaRequestsUsed` incrémenté sur usages logués / billables
- `resetIaRequests` / `lastIaReset` existent (admin / reset manuel) — pas de plafond mensuel : la cible 30/mois est abandonnée au profit des crédits mensuels d’abonnement (voir cibles)

## Templates catalogue (live)

`CVTemplate` :

- `isActive` — catalogue / création vers ce modèle
- `isPremium` — unlock requis au **download**
- `priceCents` / `priceCredits` / `unlockGifts` (JSON cadeaux)
- `stripePriceId` — Price Stripe de l’unlock € (null = pas en vente)
- `capabilities` — options premium autorisées (JSON ; `null` = toutes pour un premium) — voir « Options premium (gating) »
- `isFeatured` / `sortOrder`

Unlock : `UnlockedTemplate` + `UnlockMethod` (`GIFT` \| `CREDITS` \| `STRIPE`)  
Service : `unlockedTemplateService` (achat crédits, gifts, etc.)

Noms produit (Kyoto, Berlin…) : vision / catalogue — voir `readme.md`, pas de logique métier hardcodée sur les noms.

## Suppression et fichiers (RGPD)

- Fichiers CV (aperçus, PDF) sous la clé `<userId>/<cvId>-…` : une seule version de PDF conservée (la précédente est supprimée à la régénération).
- **Suppression d'un CV** : fichiers supprimés d'abord (`deleteByPrefix("<userId>/<cvId>-")`), puis la ligne en base. Pas de corbeille.
- **Purge de compte** (après le délai de grâce) : `deleteByPrefix("<userId>/")` (tout le dossier, y compris d'éventuels orphelins), client Stripe supprimé (best effort, les paiements restent chez Stripe pour la comptabilité), puis cascade base.
- Si le stockage échoue, la suppression s'arrête et l'erreur remonte : rien d'orphelin, l'utilisateur réessaie. Garde-fou : `sanitizeDeletePrefix` refuse un préfixe vide / court / avec `..`.
- Conservé volontairement : commandes Stripe (`userId` null, aucune donnée perso). Sorties IA (`AiResult`) : supprimées avec le CV / le compte (contiennent des données du CV). Journaux (`AiEvent`, `DownloadEvent`, `ApiErrorEvent`, `CreditSpend`) : `userId` null. Sauvegardes : rotation de l'hébergeur (à mentionner dans la politique de confidentialité).

## CV public / QR / RGPD (live)

- Défaut : `isPublic: false` ; partage opt-in (`publicSlug`) — **audit V1 OK** (schema + tests Prisma)
- Page publique : **pas encore en V1** ; dès qu’elle existe (**V4**) → `noindex, nofollow` obligatoire (voir `TODO.md` V4)
- QR : côté client (pas d’API payante dédiée)
- Suppression compte (**soft-delete, grâce 30 j**) : UI profil (`ProfileDangerZone` + confirmation « SUPPRIMER ») → `user.deleteAccount` pose `User.deletedAt` (données conservées, idempotent : une 2e demande ne repousse pas l’échéance) ; les sessions JWT ouvertes sont neutralisées (callback `jwt`, `deleted`). **Réactivation** : toute connexion (credentials ou OAuth) dans le délai remet `deletedAt` à null (`events.signIn`) ; `register` refuse l’email avec un message explicite. **Purge** : CRON quotidien `GET/POST /api/cron/purge-deleted-accounts` (`Authorization: Bearer $CRON_SECRET`, fermé sans secret) → `userService.purgeExpiredAccounts` → `purgeAccount` (cascades Prisma, events en `SetNull`, tokens reset + fichiers + client Stripe nettoyés) ; un échec n’arrête pas les autres comptes et est retenté au passage suivant.
- Pages légales V1 : `/cgu`, `/politique-de-confidentialite`, `/mentions-legales` + footer ; acceptation CGU/privacy obligatoire à l’inscription email (`acceptTerms`). **OAuth Google/GitHub** : pas encore branché sur cette case — à traiter avant d’activer vraiment ces providers (voir `TODO.md`).
- Compteur de suppressions (dashboard admin) : `AccountDeletionEvent` (`REQUESTED` à la demande, `RESTORED` à la réactivation, `PURGED` à la purge) — type + date uniquement, **jamais** d'identifiant ni d'email ; écrit dans la même transaction que le changement d'état (aucun doublon sur demandes simultanées). `adminDashboardService.getAccountDeletionStats(period)` : volumes sur la période, totaux, écart vs période précédente.
- Funnel produit (dashboard admin) : `adminDashboardService.getFunnelStats(period)` — **cohorte** = comptes créés sur la période, suivis jusqu'à aujourd'hui ; étapes en utilisateurs distincts : inscrit → profil → CV → téléchargement → achat (`Order` PAID / REFUNDED / PARTIALLY_REFUNDED), + branche IA (`AiEvent`) hors parcours. Taux vs inscrits et vs étape précédente ; écart d'inscrits vs période précédente. Aucune table dédiée ; les visites avant inscription ne sont pas mesurées (voir TODO « Acquisition »).
- Stats admin : agrégats dashboard **sans** PII (emails) ; listes nominatives = outil ops `ADMIN` uniquement — pas d’anonymisation V1 ; IA « query mes data » hors scope (freeze admin)

## Services / fichiers clés

| Domaine | Où |
|---------|-----|
| Quotas CV / DL / grants | `src/services/user/userService.ts` |
| Accès template | `templateAccess.ts`, `templateAccessService.ts`, `unlockedTemplateService.ts` |
| Options premium | `src/services/commons/premiumOptions.ts` (pures), `templateAccessService.assertLayoutAllowed` |
| Billing IA | `src/services/ai/aiBillingService.ts` |
| Quota import | `src/services/ai/cvImportQuota.ts` |
| Admin crédits / users | `src/services/admin/*` |
| Packs Stripe / unlock template / commandes | `src/services/billing/stripeCheckoutService.ts`, `src/services/admin/adminOrderService.ts` |
| Promotions (prix, plafonds, admin) | `src/services/billing/promotionPricing.ts` (pur), `promotionService.ts`, `priceQuoteService.ts`, `src/services/admin/adminPromotionService.ts` |

## Cibles produit (non garanties par le code)

Ne pas implémenter / affirmer comme déjà vrai sans re-vérifier :

| Cible | Statut typique |
|-------|----------------|
| Abo actif (`plan !== FREE` + `subscriptionEnd > now`) → DL sans logo inclus, sans débit de crédit, dans la limite du plafond journalier. Jamais « illimité » (`readme` 4.5) | **V4** ; débit DL actuel = crédits |
| Crédits mensuels d'abonnement (inclus + offerts : Standard 6 + 2, Premium 10 + 4, Premium Plus 20 + 6) : stock **distinct** de `downloadCredits` / `freeDownloadsRemaining` (nouveaux champs : 2 compteurs + début de cycle) ; remis à la valeur de la formule à chaque cycle **calé sur la date de souscription** tant que l'abo est actif (pas de report, inclus comme offerts), 0 à l'expiration ; prélevés **en priorité** avant les crédits achetés ; jamais touchés par `charge.refunded` | **V4** |
| Modale si re-DL &lt; 10 min | **Live** — `DialogRecentDownloadWarn` + `recentDownloadWarn` |
| ~3 DL / jour / CV anti-abus | **Live** — 3 / 24 h glissantes (`downloadGuards`) |
| Renommage `PREMIUM_PLUS_IA` → `PREMIUM_PLUS` (migration Prisma) ; **abandon** du plafond 30 req/mois et du CRON de reset : l'IA passe par les crédits mensuels | **V4** |
| Webhooks Stripe (unlock template, abo) | Packs crédits et unlock template € **live** (Checkout, commande locale, webhooks paid / expired / refund) ; abos **V4** |
| Abonnement payé en une fois (1, 3 ou 6 mois ; −10 % / −25 % ; sans reconduction auto) → `subscriptionEnd = now + durée` ; aucune formule ne donne d'accès libre aux templates premium — grille : `readme` 4.2 | **V4** — paiement Checkout unique, comme les packs |
| Cadeau emplacements à l'ouverture d'un abo : `maxCvs` porté à la cible (1 mois : Standard 1, Premium 2, Plus 2 ; 3–6 mois : Standard 2, Premium 2, Plus 3) **à vie** ; + 2 `downloadCredits` par emplacement déjà possédé au-delà du premier ; one-shot **par formule** (grant `@@unique([userId, reason])` recommandé) | **V4** |
| Jeton template offert : Premium / Plus engagés 3–6 mois → 1 jeton **par abonnement**, valable jusqu'à `subscriptionEnd` ; utilisé au download d'un premium non débloqué → `UnlockedTemplate` (`GIFT`) **à vie** | **V4** |
| Remboursement intégral d'un abo : aucun remboursement en argent des cadeaux, mais reprise maximale sans suppression de données — `plan` → `FREE` + crédits mensuels à 0 ; emplacements offerts repris avec `maxCvs >= cvCount` ; crédits de compensation repris (plancher 0) ; jeton non utilisé annulé ; `UnlockedTemplate` obtenu par jeton retiré ; grant one-shot annulé (re-cadeau possible plus tard). Remboursement partiel : rien de repris | **V4** |
| CV en ligne réservé aux abonnés (toutes formules) ; bonus par formule (URL perso, QR perso, boutons…) à définir | **V4** |
| Finition V1 (header split, tips, footers logo, cover letter, freeze admin, RGPD min, 3 DL/j, modale 10 min) | Voir `docs/v1-roadmap.md` + `TODO.md` — hors scope tant que non demandé |
| Nouveaux headers, compositions inédites, image de fond **exclusifs** aux templates premium | **V3** — socle de gating **live** (deuxième police) ; ces options restent à développer puis à ajouter à `premiumOptions.ts` |
| Quels templates sont `isPremium` | **V3** — 11 au seed (Valencia, Seville, Rome, Athens, Venice, Lima, Quito, Accra, Bogota, Santiago, Nairobi) ; prix unique, Price Stripe à poser en admin (le seed ne l'écrase plus) |
| Guest / localStorage + paywall | **V3** avec Stripe — livré (impression unique, voir « Impression unique sans compte ») |
| Tracker candidatures | Parking — après que l’app vive |

Quand une cible est codée : la monter dans les sections live et retirer / réduire ici.
