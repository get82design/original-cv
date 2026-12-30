# Règles métiers

À faire respecter **côté serveur** (services / routers). L’UI affiche et appelle tRPC ; elle ne débite pas seule.

- Pricing / vision long format : [`readme.md`](../readme.md)
- Modèle (User, grants, events) : [`data-model.md`](./data-model.md)
- Paiements Stripe, promotions, compta : [`billing.md`](./billing.md)
- IA (quotas, crédits, résultats) : [`ai.md`](./ai.md)

**Convention de ce doc** : tout ce qui est ici est du **comportement live** (code). Les cibles produit non codées sont dans [`targets.md`](./targets.md), jamais mélangées aux invariants.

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
- **Actifs** : 1 Mini au premier enregistrement du profil (`PROFILE_CREATED`) et 1 au premier CV enregistré (`FIRST_CV_SAVED`), via `grantMilestoneGift` dans les services d’enregistrement. Un échec du cadeau n’annule pas l’enregistrement.
- `TEMPLATE_PURCHASED` n’est accordé nulle part (les cadeaux d’un déblocage passent par `unlockGifts`).

## Compte désactivé (admin)

`User.isActive = false` : connexion refusée (mot de passe, Google, GitHub) et session ouverte neutralisée au prochain appel (`server/auth.ts`, `middleware.ts`). Réactivation : accès rétabli.

**Rattachement Google / GitHub** : seulement avec un email vérifié par le fournisseur (`server/oauthEmail.ts`), sinon refus. L'inscription par mot de passe ne vérifie pas l'email : à la première preuve de propriété (`User.emailVerified` encore vide), mot de passe, comptes rattachés et sessions ouvertes du compte sont retirés (`userService.claimVerifiedEmail`). Si un mot de passe a été retiré, une fenêtre le dit une fois après la connexion (`Session.passwordRemoved`, `DialogPasswordRemoved`) ; il se redéfinit par « Mot de passe oublié ».

**Durée de session** : 30 jours, ou 24 h si « Se souvenir de moi » est décoché (connexion par mot de passe).

## Achats et paiements (Stripe)

Détail dans [`billing.md`](./billing.md) : packs de crédits (et plafond de solde), emplacement CV, unlock template en €, impression sans compte, promotions, livre des recettes.

- **Accord obligatoire avant tout achat en euros** : CGV + demande d’exécution immédiate, vérifié côté serveur sur la version courante et enregistré sur la commande. Rien à cocher pour un achat en crédits.
- **Rétractation** : `/retractation`, avec ou sans compte ; demande toujours enregistrée, accusé par email, traitement et remboursement manuels (`/admin/withdrawals`, Stripe).

## Templates premium

### Accès au téléchargement

- Création / édition d’un CV sur template premium **actif** : autorisée
- **Download** d’un premium sans `UnlockedTemplate` : refusé (`PREMIUM_LOCKED`)
- Détail règles catalogue : `src/services/commons/templateAccess.ts` + `templateAccessService`

### Seed

- Seedés premium (11) : liste `PREMIUM_SEED_TEMPLATE_NAMES` (`prisma/seedDatas/cv-template/index.ts`, source de vérité). Le seed pose `isPremium` seulement : `priceCents`, `stripePriceId` (et `unlockGifts`) se posent en admin — sans eux, non vendables.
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

## IA

Détail dans [`ai.md`](./ai.md) : import CV (quotas fenêtres glissantes), features facturées en crédits (`aiBillingService`), résultats conservés (`AiResult`), compteur `iaRequestsUsed`.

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
- Conservé volontairement : commandes Stripe (`userId` null, aucune donnée perso). Demandes de rétractation (`WithdrawalRequest`) : `userId` null, coordonnées effacées à la purge si la demande est close, sinon à sa clôture (voir `billing.md`). Sorties IA (`AiResult`) : supprimées avec le CV / le compte (contiennent des données du CV). Journaux (`AiEvent`, `DownloadEvent`, `ApiErrorEvent`, `CreditSpend`) : `userId` null. Sauvegardes : rotation de l'hébergeur (à mentionner dans la politique de confidentialité).

## CV public / QR / RGPD (live)

- Défaut : `isPublic: false` ; partage opt-in (`publicSlug`) — **audit V1 OK** (schema + tests Prisma)
- Page publique : **pas encore en V1** ; dès qu’elle existe (**V4**) → `noindex, nofollow` obligatoire (voir `TODO.md` V4)
- QR : côté client (pas d’API payante dédiée)
- Suppression compte (**soft-delete, grâce 30 j**) : UI profil (`ProfileDangerZone` + confirmation « SUPPRIMER ») → `user.deleteAccount` pose `User.deletedAt` (données conservées, idempotent : une 2e demande ne repousse pas l’échéance) ; les sessions JWT ouvertes sont neutralisées (callback `jwt`, `deleted`). **Réactivation** : toute connexion (credentials ou OAuth) dans le délai remet `deletedAt` à null (`events.signIn`) ; `register` refuse l’email avec un message explicite. **Purge** : CRON quotidien `GET/POST /api/cron/purge-deleted-accounts` (`Authorization: Bearer $CRON_SECRET`, fermé sans secret) → `userService.purgeExpiredAccounts` → `purgeAccount` (cascades Prisma, events en `SetNull`, tokens reset + fichiers + client Stripe nettoyés) ; un échec n’arrête pas les autres comptes et est retenté au passage suivant.
- Pages légales : `/cgu`, `/cgv` (projet, à valider), `/politique-de-confidentialite`, `/mentions-legales`, `/retractation` + footer ; acceptation CGU/privacy obligatoire à l’inscription email (`acceptTerms`). **OAuth Google/GitHub** : pas encore branché sur cette case — à traiter avant d’activer vraiment ces providers (voir `TODO.md`).
- Compteur de suppressions (dashboard admin) : `AccountDeletionEvent` (`REQUESTED` à la demande, `RESTORED` à la réactivation, `PURGED` à la purge) — type + date uniquement, **jamais** d'identifiant ni d'email ; écrit dans la même transaction que le changement d'état (aucun doublon sur demandes simultanées). `adminDashboardService.getAccountDeletionStats(period)` : volumes sur la période, totaux, écart vs période précédente.
- Funnel produit (dashboard admin) : `adminDashboardService.getFunnelStats(period)` — **cohorte** = comptes créés sur la période, suivis jusqu'à aujourd'hui ; étapes en utilisateurs distincts : inscrit → profil → CV → téléchargement → achat (`Order` PAID / REFUNDED / PARTIALLY_REFUNDED), + branche IA (`AiEvent`) hors parcours. Taux vs inscrits et vs étape précédente ; écart d'inscrits vs période précédente. Aucune table dédiée ; les visites avant inscription ne sont pas mesurées (voir TODO « Acquisition »). **Source d'acquisition** : `User.acquisitionSource / Medium / Campaign`, première source posée **une seule fois** (UTM, sinon domaine du referrer externe), nettoyée côté serveur (`acquisitionSource.ts`). **Aucun stockage navigateur** (pas de bandeau) : lue seulement sur `/register` ou `/login` (`acquisitionFromUrl.ts`), envoyée avec `user.register`, ou via les `utm_*` du callbackUrl OAuth puis `user.recordAcquisition` (compte créé depuis moins de 10 min, sans source). Limite : un visiteur qui navigue sur le site avant de s'inscrire perd le referrer ; les liens de campagne doivent pointer vers `/register?utm_source=…`. Ventilation par source : `getAcquisitionStats`, tableau sous le funnel.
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
| Paiements Stripe, commandes, promotions | `src/services/billing/*`, `adminOrderService.ts` — voir `billing.md` |

## Cibles produit

Abonnements, crédits mensuels, CV en ligne et autres intentions non codées : [`targets.md`](./targets.md). Quand une cible est codée, la monter dans une section live et la retirer de `targets.md`.
