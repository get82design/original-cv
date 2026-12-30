# Paiements Stripe, promotions et comptabilité

Comportement **live**, appliqué côté serveur. Règles générales (plans, DL, templates, RGPD) : [`business-rules.md`](./business-rules.md). IA : [`ai.md`](./ai.md). Modèle (`Order`, `Promotion`…) : [`data-model.md`](./data-model.md).

Fichiers clés : `src/services/billing/` (`stripeCheckoutService`, `promotionService`, `promotionPricing`, `priceQuoteService`, `guestPdfService`, `cvSlotCreditService`), `src/services/admin/adminOrderService.ts`, webhook `pages/api/webhooks/stripe.ts`.

Invariants communs : le prix encaissé est **toujours** celui du Price Stripe ou calculé serveur (jamais envoyé par le client) ; chaque webhook est **idempotent** (`Order.stripeSessionId` unique) ; le crédit / déblocage n'est posé qu'à `checkout.session.completed`.

## CGV et accord avant paiement

- Page `/cgv` : **projet non validé par un juriste**, champs « [À compléter…] » visibles.
- Version : `CGV_VERSION` (`src/utils/salesTerms.ts`, seule source client / serveur). **À changer à chaque modification du texte des CGV ou des cases** : c'est elle qui dit ce que l'acheteur a accepté.
- Deux cases, jamais cochées d'avance, avant **tout achat en euros** (`SalesConsentGate`) : acceptation des CGV, puis demande d'exécution immédiate (texte propre au PDF sans compte). Aucune case pour les achats en crédits.
- Points d'achat couverts : `DialogBuyCredits` (pack), `TemplateDetailPage` et `DialogDownloadCv` (modèle, depuis l'éditeur et le profil), `CvSlotBuyPanel` (emplacement, depuis `DialogBuyCvSlot` et `DialogCvLimitReached`), `DialogDownloadCv` en mode invité (PDF sans compte).
- **Contrôle serveur** : `requireSalesConsent` (`services/billing/salesConsent.ts`) au début des quatre créations de Checkout. Accord incomplet ou version différente de la version courante → `ValidationError`, sans appel Stripe ni commande.
- Trace : `Order.termsVersion` et `Order.termsAcceptedAt` (date serveur, couvre les deux cases). `null` = commande antérieure.

## Rétractation en ligne

### Demande

- Page publique `/retractation` (pied de page « Renoncer au contrat ici » + profil), compte facultatif : saisie, récapitulatif, « Confirmer la rétractation ». Service `withdrawalService`, table `WithdrawalRequest`.
- La demande est **toujours enregistrée**, même sans commande retrouvée, hors délai, ou si l'email échoue. Le délai s'apprécie en admin, jamais par un refus automatique.
- Rapprochement avec une commande payée : connecté → ses propres commandes seulement ; visiteur → email de l'achat identique **et** une seule commande correspondante (référence, ou produit + jour d'achat). Sinon `orderId` reste null.
- **Aucune divulgation** : la réponse et l'accusé ne disent jamais si une commande a été retrouvée.
- Idempotence : `idempotencyKey` aléatoire du formulaire ; connecté, une déclaration identique encore à traiter pour la même commande est réutilisée.
- Rate-limit : 5 / h / IP, en mémoire (comme `guest.createCheckout`).
- Accusé (`sendWithdrawalReceiptEmail`) : déclaration, date et heure de Paris, numéro ; saisies échappées (`escapeHtml`). `receiptStatus` = `SENT` seulement si l'email est parti ; sinon l'écran le dit et propose de renvoyer.

### Traitement (admin)

- `/admin/withdrawals` : demandes à traiter, date limite de remboursement (14 jours après réception), statut à traiter / traitée / refusée. Changer le statut **ne rembourse rien**.
- **Remboursement à la main dans Stripe.** Un remboursement partiel ne reprend pas les crédits : ajuster le solde du compte.
- Montant suggéré (`withdrawalRefund.ts`), seulement si le calcul est fiable :
  - pack : intégral si aucun Original dépensé depuis l'achat ; prorata si le solde et les dépenses ne viennent que de ce pack ; sinon « À calculer » ;
  - modèle : intégral sans téléchargement avec ce modèle ni crédit inclus utilisé ; sinon règle à fixer ;
  - emplacement : intégral (règle à fixer) ; PDF sans compte : intégral seulement s'il n'a pas été fourni ;
  - rien au-delà de 14 jours, ni pour une commande déjà remboursée.

### RGPD

- Incluses dans l'export du compte.
- Purge du compte : la ligne reste, comme `Order` (`userId` null), car elle prouve la demande. Demande close → nom, email et référence effacés. Demande **à traiter** → coordonnées gardées jusqu'à la clôture (`eraseContactOnClose`), sinon la personne ne pourrait plus être remboursée.
- Pas encore fait : durée de conservation et purge des demandes envoyées sans compte (à fixer avec le juriste).

## Packs de crédits

### Achat

- Catalogue admin `CreditPack` : `priceCents` = affichage ; le montant encaissé est le Price Stripe (`stripePriceId`).
- Compte connecté : Checkout hébergé. Une commande `Order` est créée à l’ouverture (`PENDING`).
- `checkout.session.completed` la passe en `PAID`, fige `amount_total`, et crédite `downloadCredits` puis, s’il y en a, `freeDownloadsRemaining`, une seule fois.
- Session expirée ou paiement asynchrone échoué : `EXPIRED` seulement si la commande est encore `PENDING` (pas de crédit). Un refus de carte dans Checkout ne change pas le statut : la session reste ouverte.

### Plafond de solde

`MAX_CREDIT_BALANCE` (50, `src/services/commons/creditCap.ts`, seule source) s'applique **séparément** à `downloadCredits` et `freeDownloadsRemaining`.

- **Achat d'un pack** : `assertPackFitsCap` **refuse avant Checkout** (les deux soldes + le pack entier) avec un message FR explicite. Un pack payé n'est jamais tronqué au webhook.
- **Cadeaux** (`unlockGifts`, `grantFreeDownload`, déblocage multiple) : **tronqués** au plafond (`clampGifts` / `clampGrant`), sans jamais retirer de crédits.
- `Order.downloadCredits` / `freeDownloads` et `DownloadGrant.amount` stockent le montant **réellement accordé** : le remboursement ne reprend que cela.
- Hors plafond : ajustement manuel en admin, remboursements, crédits d'abonnement V4 (stock distinct).

### Remboursement et suppression de compte

- Pas d’action dans l’admin : Dashboard Stripe, puis webhook `charge.refunded`.
- Intégral → `REFUNDED` et reprise des crédits encore disponibles (plancher 0, une seule fois ; l’écart déjà consommé est noté sur la commande).
- Partiel → `PARTIALLY_REFUNDED` et montant, sans toucher au solde.
- Suppression de compte : `Order.userId` en `SetNull` (la vente reste dans le CA ; la liste affiche « Anonyme »).

### Suivi admin

- Liste `/admin/orders`.
- Dashboard : CA net = commandes payées sur la période (`paidAt`, y compris remboursées) moins leurs remboursements. `PENDING` et `EXPIRED` ne comptent pas.
- Écart vs la fenêtre précédente (comme les autres cartes) ; `null` si période = toujours. Une hausse des remboursements est une alerte.

## Micro-achat emplacement CV (3 €)

Compte connecté, paiement unique, **1 emplacement par achat** (cumulable) : `user.extraStorageSlots += 1`, **à vie** (indépendant de `maxCvs`, donc des cadeaux d’abo et de `plan`).

### Offre et prix

- Réglages `AppSetting` (`cvSlot.priceCents`, `cvSlot.stripePriceId`, `cvSlot.costPaidCredits`, `cvSlot.costFreeCredits`), modifiables en admin (`/admin/billing`, section « Micro achat », carte « Emplacement CV »).
- € et Price : repli sur l’env (`CV_SLOT_PRICE_CENTS`, `STRIPE_CV_SLOT_PRICE_ID`) puis 300 c. Coûts en crédits : base uniquement, vide = option non proposée.
- Sans Price Stripe, l’achat est fermé. Le montant encaissé est celui du Price (le prix saisi ne sert qu’à l’affichage). Lecture : `getCvSlotOffer` (`services/commons/cvSlots.ts`).

### Achat en euros

- Checkout : `billing.createCvSlotCheckout` (`returnPath?` validé comme l’unlock, défaut `/profile`) ; `billing.getCvSlotOffer` pour l’affichage.
- Commande `Order` `kind = CV_SLOT`, `cvSlots = 1`, metadata session `cvSlot: "1"`.
- Webhook (metadata `cvSlot`) : vérifie que le prix payé = `STRIPE_CV_SLOT_PRICE_ID`, puis `Order` → `PAID` + `extraStorageSlots` incrémenté dans une transaction.
- Remboursement intégral : emplacement repris **sans jamais descendre sous le nombre de CV existants** (aucune suppression de données) ; `Order.slotsReclaimed` garde ce qui a été repris. Partiel : statut et montant seulement.
- UI : bouton « Acheter un emplacement (3 €) » dans `DialogCvLimitReached`, retour sur `/profile` (le brouillon d’un nouveau CV n’est pas conservé).

### Achat en crédits

- `billing.buyCvSlotWithCredits` (`choice: free | paid`) → `cvSlotCreditService` débite `freeDownloadsRemaining` ou `downloadCredits` (garde `gte` sur le solde, pas de passage sous 0) et ajoute 1 slot dans la même transaction.
- Pas de commande ni de remboursement associé.

### Suivi des dépenses de crédits (`CreditSpend`)

- Chaque achat en crédits (slot, déblocage d’un template en crédits) écrit une ligne `CreditSpend` (`kind` `CV_SLOT` \| `TEMPLATE_UNLOCK`, `method` `PAID` \| `FREE`, `creditsSpent`, `label` en snapshot) dans la même transaction que le débit.
- Les usages IA restent dans `AiEvent`.
- Admin : `/admin/credit-spends` (période, type, solde débité, email ; totaux par type). Seuls les achats faits depuis ce suivi sont listés (pas d’historique rétroactif).

## Unlock d’un template premium en €

- Compte connecté uniquement, **prix unique** (pas de prix visiteur différent). L’impression invité est un produit distinct, sans crédit ni cadeau et sans `UnlockedTemplate` (voir plus bas).
- Catalogue : `CVTemplate.priceCents` = affichage ; le montant encaissé est le Price Stripe (`CVTemplate.stripePriceId`). Vendable = actif + premium + `priceCents > 0` + `stripePriceId`.

### Checkout et webhook

- Checkout : `billing.createTemplateUnlockCheckout` (`templateId`, `returnPath?` = chemin interne validé par regex, défaut `/modeles/[slug]`).
- Refus si déjà débloqué (`TEMPLATE_ALREADY_UNLOCKED`).
- Commande `Order` `kind = TEMPLATE_UNLOCK`, `templateId` en snapshot, cadeaux (`unlockGifts`) figés sur la commande.
- Webhook (metadata `templateId`) : vérifie que le prix payé = `stripePriceId`, puis dans une transaction :
  - `Order` → `PAID` ;
  - `UnlockedTemplate` (`STRIPE`) ;
  - `downloadCredits` / `freeDownloadsRemaining` + `DownloadGrant` (`TEMPLATE_UNLOCK:<templateId>`).
- Déjà débloqué (cadeau admin, double achat) : commande payée, aucun cadeau redonné.

### Remboursement

- Intégral : l’`UnlockedTemplate` de méthode `STRIPE` est supprimé et les cadeaux encore disponibles repris (plancher 0). Un unlock `GIFT` / `CREDITS` préexistant n’est jamais retiré.
- Partiel : statut et montant seulement.

## Impression unique sans compte (guest)

### Parcours visiteur

- Visiteur non connecté : éditeur complet, brouillon en localStorage (`guestCvDraft`, photo comprise si data URL compressée ≤ 400 000 car.), **pas d'IA**, pas de sauvegarde.
- Le téléchargement est un achat unique : PDF **sans logo**, **sans crédit ni cadeau**, pas d'`UnlockedTemplate`.

### Prix

- Template premium : son `priceCents` + `stripePriceId` (prix du catalogue).
- Template gratuit : réglages `AppSetting` `guestPdf.priceCents` / `guestPdf.stripePriceId` (repli env `GUEST_PDF_PRICE_CENTS`, `STRIPE_GUEST_PDF_PRICE_ID`, défaut 3,99 € sans Price), modifiables en admin (`/admin/billing`, Micro achat, carte « Impression sans compte »).
- Sans Price, achat fermé (`resolveGuestPdfOffer`, `services/commons/guestPdf.ts`).

### Checkout et génération

- `guest.createCheckout` : public, rate-limit 5 / h / IP, en mémoire.
- Le serveur valide le CV (`cvSaveSchema`, snapshot ≤ 1,5 Mo, photo ≤ 400 000 car., template actif, options premium contrôlées) et **fige le snapshot** dans `GuestPdfPurchase` avant de payer : pas de modification entre paiement et PDF.
- `Order` `kind = GUEST_PDF`, `userId` null, metadata session `guestToken`.
- Webhook (`guestToken`) : vérifie le prix payé, `Order` → `PAID` (+ `customerEmail` saisi dans Checkout), puis génération Browserless **après paiement confirmé seulement** (`guestPdfService.processPurchase`, token d'impression `guest: true`, la page `/render/cv/[id]` lit le snapshot).

### Livraison, RGPD et limites

- PDF stocké sous `guest/<downloadToken>.pdf` ; snapshot **purgé** dès le PDF prêt (RGPD).
- Lien `/telecharger/<token>` (aussi envoyé par email), valable 30 jours (`expiresAt`).
- Échec de génération : relance gratuite (`guest.retry`) tant que le snapshot existe. Panne visible dans « Erreurs API » (`guest.generate`, voir `recordPdfFailure`) ; l'invité voit un message fixe.
- Remboursement intégral : `REFUNDED`, fichier et snapshot supprimés, le lien ne livre plus rien. Partiel : statut et montant seulement.
- Pas encore fait : purge planifiée des achats expirés ; rattachement d'une commande guest à un compte par email.

## Promotions

Modèle `Promotion`, calcul côté serveur.

### Niveaux et remise

- Trois niveaux (`scope`) :
  - **`ITEM`** : un pack, un template premium ou l'emplacement CV ;
  - **`SITE`** : tout le catalogue payant, ou un type d'article ;
  - **`CODE`** : saisi au paiement, périmètre libre (tout le catalogue, un type ou un article).
- Remise en % (1–100) ou en montant fixe (centimes). Périmètre : `targetKind` + `targetId` (null = tous).
- **Jamais un prix calculé par le client** : l'UI envoie seulement l'article et le `code` saisi. Le prix catalogue est relu en base, puis `promotionService.quote` calcule le prix final (`promotionPricing.computePrice`, fonction pure).

### Règles de calcul

- **Pas de cumul** : une seule promo par commande, la plus avantageuse entre la meilleure promo automatique (`ITEM` / `SITE`, article et site ne s'additionnent pas) et le code. À remise égale l'automatique gagne : le code n'est alors pas consommé (`codeIgnored`, info affichée au client).
- **Plancher** : le prix final ne descend jamais sous 0,50 € (minimum Stripe EUR) ; la remise est bornée en conséquence.
- Une promo est applicable si elle est active, dans ses dates (début inclus, fin exclue) et sous ses plafonds.

### Erreurs de code

Une promo automatique au plafond est ignorée sans bruit. Un **code** invalide lève une erreur :

- « Code promo invalide ou expiré » (même message pour inconnu / désactivé / hors dates) ;
- « Ce code ne s'applique pas à cet article » ;
- « Ce code n'est plus disponible » (plafond global) ;
- « Vous avez déjà utilisé ce code » (plafond par compte).

### Plafonds

- `maxRedemptions` (global) et `maxPerUser` (par compte) sont comptés sur les commandes `PENDING`, `PAID` et `PARTIALLY_REFUNDED` portant le `promotionId`.
- `EXPIRED` et **`REFUNDED` (remboursement intégral) libèrent la place** ; un remboursement partiel la conserve.
- À la création de la commande, un verrou advisory par promo (`promotionService.reserve`) revérifie les plafonds dans la même transaction : deux Checkouts simultanés ne dépassent pas un plafond.

### Stripe, trace et remboursement

- Le Price d'origine reste sur la ligne du Checkout (la vérification `paidPriceId` du webhook est inchangée).
- La remise passe par un **coupon éphémère** du montant exact (`amount_off`, `duration: once`, `max_redemptions: 1`) créé au Checkout. Pas de Promotion Code Stripe (plafond par compte et prix barré non gérés).
- Trace sur `Order` : `amountCents` = prix payé (`amount_total` une fois payé), `listAmountCents` = prix catalogue, `discountCents`, `promotionId` (`SetNull` si la promo est supprimée). Le CA du dashboard reste le prix réellement encaissé.
- Remboursement inchangé (Dashboard Stripe + webhook `charge.refunded`). Les crédits repris sont ceux de la commande (la promo n'a pas modifié ce que l'utilisateur a reçu) ; seul le plafond est libéré.

### Périmètre et affichage

- **Hors périmètre** : l'impression invité (`GUEST_PDF`) n'a **aucun code** (pas de compte pour le plafond par compte) et n'est pas encore couverte par les promos automatiques. L'achat d'emplacement CV n'a pas de champ code dans l'UI (promos automatiques seulement).
- `billing.quotePrice` (article) et `billing.quotePacks` (packs) renvoient prix catalogue / final / libellé pour **ce compte** ; sans session la fiche template affiche le prix catalogue.
- Les autres entrées d'achat d'un template (éditeur, profil) affichent encore le prix catalogue : le Checkout facture bien le prix promo.

### Admin

- `/admin/promotions` : créer, modifier, activer / désactiver. Pas de suppression, l'historique reste rattaché aux commandes.
- Stats par promo : utilisations (vs plafond), commandes payées, remise accordée, encaissé.
- Le type (`scope`) ne change pas après création ; un code est en majuscules (`[A-Z0-9_-]{3,40}`), unique.

## Livre des recettes (comptabilité micro-entreprise)

- Admin : carte « Livre des recettes » en haut de `/admin/orders` (période mois / trimestre / année, totaux, export CSV). Procédure `admin.exportRevenueBook` (`adminRevenueBookService`, périodes dans `revenueBookPeriod.ts`).
- **Périodes calendaires à l'heure de Paris** (bornes incluses), pas les fenêtres glissantes du dashboard : un paiement du 30/11 à 23 h 30 compte en novembre.
- **Encaissement** = commande `PAID`, `REFUNDED` ou `PARTIALLY_REFUNDED` dont `paidAt` tombe dans la période, au montant réellement payé (`amountCents`).
- **Remboursement** = ligne négative à la date `refundedAt`, du montant `refundedAmountCents`. Une commande payée en octobre et remboursée en novembre : +X en octobre, −X en novembre.
- Total = chiffre d'affaires de la période, **brut** (frais Stripe non déduits, comme le demande la déclaration micro).
- Limite : plusieurs remboursements partiels successifs sont cumulés sur la date du **premier** (`refundedAt` n'est posé qu'une fois). Cas rare ; vérifier dans Stripe si besoin.
- Client : email du compte, sinon email saisi au Checkout ; « Compte supprimé » si le compte a été purgé (la commande reste, `userId` à null).
- **Exporter et archiver chaque période close** : c'est le fichier à conserver, pas l'écran.
- CSV : séparateur `;`, BOM UTF-8, CRLF, montants avec virgule (s'ouvre tel quel dans Excel FR) ; textes commençant par `= + - @` préfixés d'une apostrophe (pas d'injection de formule).
