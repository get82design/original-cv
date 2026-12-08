# Original CV — Vision & offre

> Dernière mise à jour : octobre 2026

Ce document porte la **vision produit, la grille tarifaire et les cibles**. Le comportement réel du code est décrit dans `docs/` et fait foi :

| Sujet | Doc |
|---|---|
| Règles métier live (quotas, téléchargements, IA, packs, RGPD) | [`docs/business-rules.md`](./docs/business-rules.md), [`ai.md`](./docs/ai.md), [`billing.md`](./docs/billing.md) |
| Modèle de données | [`docs/data-model.md`](./docs/data-model.md) |
| Stack technique | [`docs/stack.md`](./docs/stack.md) |
| Catalogue des templates | [`docs/cv-templates-catalog.md`](./docs/cv-templates-catalog.md) |
| Périmètre V1 | [`docs/archive/v1-roadmap.md`](./docs/archive/v1-roadmap.md) |

Convention : tout ce qui est marqué **cible** ici n'est pas (encore) garanti par le code.

## 1. Vision

Original CV accompagne la recherche d'emploi : éditeur de CV A4, profil servant de vivier de données réutilisable, outils IA (import, relecture, réécriture, lettre de motivation, comparaison avec une offre ou une fiche métier) et, à terme, CV en ligne avec QR code.

La recherche d'emploi est une phase de transition temporaire. Le modèle économique reste donc souple et honnête, sans abonnement « vampire » : des achats à l'acte pour les besoins ponctuels, et des abonnements payés en une fois, sans reconduction subie, pour les recherches plus longues.

Principe UX transversal : l'outil est **bienveillant**. Il prévient avant une action qui pourrait coûter inutilement (modale de retéléchargement rapide, live).

## 2. Accès gratuit (sans abonnement)

| | Sans compte | Avec compte |
|---|---|---|
| Création / édition d'un CV | Cible V3 (brouillon local + paywall) | ✅ |
| CV sauvegardés | ❌ | 1 (`maxCvs`) |
| Profil (vivier de données) | ❌ | ✅ |
| Téléchargement avec logo | ❌ | Via les téléchargements offerts |
| Téléchargement sans logo | ❌ | Via les crédits achetés |
| Import de CV par IA | ❌ | ✅ (quota : 2 / 24 h, 5 / 7 j, 10 / 30 j) |
| Fiche métier ROME | ❌ | ✅ |
| Autres fonctions IA | ❌ | Payées en crédits |
| CV en ligne (consultable par un tiers) | ❌ | ❌ |

**Téléchargements offerts** : un cadeau unique à certaines étapes (profil créé, premier CV sauvegardé, template acheté). Ils produisent un PDF avec logo.

## 3. Achats à l'acte

### 3.1 Les deux types de crédits

| | Stock en base | Usage |
|---|---|---|
| Crédits **payants** | `downloadCredits` | PDF sans logo, fonctions IA payantes |
| Crédits **offerts** | `freeDownloadsRemaining` | PDF avec logo, fonctions IA ouvertes au paiement « gratuit » |

Le coût d'une fonction IA en crédits est réglé par fonction (`AiFeaturePrice`), en crédits offerts et/ou payants.

### 3.2 Packs de crédits (live, catalogue configurable en admin)

| Pack | Prix | Crédits payants | Crédits offerts |
|---|---|---|---|
| Découverte | 5 € | 3 | 1 |
| Standard | 10 € | 8 | 2 |
| Pro | 20 € | 20 | 5 |

Paiement par Stripe Checkout. En cas de remboursement intégral, les crédits encore disponibles sont repris ; un remboursement partiel ne touche pas au solde.

### 3.3 Templates premium (cible V3)

- Catalogue actuel : 50 templates, tous gratuits.
- Un template premium s'édite librement ; c'est le **téléchargement** qui exige de l'avoir débloqué.
- Déblocage possible en cadeau, en crédits ou par paiement Stripe.
- Prix envisagé : 5 € à 10 €, avec des crédits inclus (payants et offerts). **Stratégie à définir.**
- Cible avant fin V3 : options et mises en page réservées aux templates premium.

### 3.4 Extension de stockage (cible V3)

3 € pour un emplacement de CV supplémentaire, sans abonnement.

## 4. Abonnements (cible V4)

### 4.1 Principe : engagement payé en une fois

L'utilisateur choisit une durée, paie la totalité immédiatement et profite de son abonnement sur toute la période. Plus la durée est longue, plus le prix mensuel baisse. Pas de reconduction automatique : un rappel avant l'échéance invite à renouveler.

Techniquement, un paiement Checkout unique (comme les packs) suffit : `subscriptionEnd = maintenant + durée`, ou prolongation si un abonnement est encore actif.

### 4.2 Grille tarifaire

Même dégressivité pour toutes les formules : **−10 % sur 3 mois, −25 % sur 6 mois** (arrondie à l'euro pour le Standard).

| Formule | 1 mois | 3 mois | 6 mois |
|---|---|---|---|
| Standard | 15 € | 40 € (13,33 €/mois) | 67 € (11,17 €/mois) |
| Premium | 20 € | 54 € (18 €/mois) | 90 € (15 €/mois) |
| Premium Plus | 30 € | 81 € (27 €/mois) | 135 € (22,50 €/mois) |

### 4.3 Contenu des formules

| | Standard | Premium | Premium Plus |
|---|---|---|---|
| Téléchargements sans logo | Inclus (4.5) | Inclus | Inclus |
| CV en ligne | ✅ | ✅ | ✅ |
| Crédits par mois (inclus + offerts) | 6 + 2 | 10 + 4 | 20 + 6 |
| CV à vie, engagement 1 mois | 1 | 2 | 2 |
| CV à vie, engagement 3 ou 6 mois | 2 | 2 | 3 |
| Template premium offert, engagement 3 ou 6 mois | — | 1 | 1 |

Aucune formule ne donne un accès libre aux templates premium : ils s'obtiennent en cadeau (4.4) ou en les achetant, y compris avec les crédits de l'abonnement.

L'ancienne formule « Premium Plus IA » devient **Premium Plus**, sans quota de 30 requêtes par mois : l'IA passe par les crédits, comme partout.

### 4.4 Cadeaux d'abonnement

**Emplacements de CV (à vie)**

- À l'ouverture de l'abonnement, `maxCvs` est porté au nombre de CV prévu par la formule et la durée (4.3) s'il est en dessous. Ces emplacements restent après la fin de l'abonnement.
- En plus, l'utilisateur reçoit **2 crédits payants** (`downloadCredits`, sans expiration) par emplacement qu'il possédait déjà au-delà du premier gratuit, qu'il l'ait acheté ou reçu d'un ancien abonnement.
- Exemple : un utilisateur à 2 CV prend Premium Plus 3 mois → il passe à 3 CV et reçoit 2 crédits.
- Cadeau unique **par formule** : un renouvellement de la même formule n'en redonne pas ; passer à une formule supérieure donne le cadeau de celle-ci. Recommandé : le tracer comme un cadeau one-shot (même principe que les téléchargements offerts).

**Template premium offert**

- Premium et Premium Plus, engagement de 3 ou 6 mois : un jeton « template au choix ».
- Un nouveau jeton **à chaque abonnement de 3 mois ou plus** (contrairement aux emplacements).
- Le jeton n'est utilisable **que pendant l'abonnement**. Le template débloqué avec, lui, est acquis **à vie**.
- Comme le déblocage se fait au téléchargement : au téléchargement d'un template premium non débloqué, si un jeton est valide, on propose de l'utiliser (création d'un `UnlockedTemplate` en `GIFT`).

**Remboursement intégral d'un abonnement**

Les cadeaux n'ont pas de valeur monétaire : ils ne sont jamais remboursés en argent. En revanche, on reprend tout ce qui peut l'être, sans jamais supprimer de données :

- abonnement terminé immédiatement (`plan` repasse à `FREE`) et crédits mensuels remis à 0 ;
- emplacements offerts repris dans la limite des CV existants (`maxCvs` ne descend jamais sous le nombre de CV déjà créés) ;
- crédits de compensation repris s'ils sont encore disponibles (plancher 0) ;
- jeton template annulé s'il n'a pas servi ; template débloqué avec le jeton retiré (le CV reste éditable, seul le téléchargement redevient bloqué) ;
- le cadeau est annulé dans la trace one-shot, il pourra donc être reçu lors d'un futur abonnement.

Un remboursement partiel ne reprend rien, comme pour les packs.

### 4.5 Téléchargements & crédits des abonnés

Le terme « illimité » est abandonné.

**Téléchargements** : inclus sans logo et sans consommer de crédit, dans la limite anti-abus de 3 téléchargements par CV et par 24 h.

**Crédits mensuels d'abonnement** : un stock **distinct** des crédits achetés en pack (montants en 4.3).

- Utilisables **dans le mois en cours seulement**, crédits inclus comme crédits offerts : à chaque nouveau cycle, le stock est remis à la valeur de la formule (pas d'addition, pas de report), tant que l'abonnement est actif. À l'expiration, il tombe à 0.
- Cycle **calé sur la date de souscription**, pas sur le mois calendaire.
- Prélevés **en priorité** : un usage payé en crédits puise d'abord dans le stock d'abonnement, puis dans les crédits achetés.
- Les crédits inclus jouent le rôle des crédits payants (PDF sans logo, IA payante), les crédits offerts celui des crédits offerts (PDF avec logo, IA « gratuite »).
- Jamais remboursables ni repris par un remboursement de pack : ils font partie du prix de l'abonnement.
- Nouveaux champs en base à prévoir (deux compteurs + début du cycle en cours).

**Coût de l'IA** : mesuré sur 43 requêtes réelles, environ 2 k tokens en entrée et 0,9 k en sortie par requête, soit ~0,003 $ (Gemini Flash) à ~0,012 $ (Gemini Pro). Un abonné Premium Plus qui consomme ses 26 crédits coûte au plus ~0,50 $ par mois en IA. Tarifs Gemini à revérifier. Point de vigilance : l'import de CV en PDF, plus lourd en entrée, mais déjà bridé par ses quotas.

## 5. CV en ligne & QR code (cible V4)

Un candidat imprime le QR code sur son CV papier ou partage le lien : le recruteur ouvre le CV en un clic sur mobile. Chaque scan fait aussi connaître le produit.

- **Réservé aux abonnés**, toutes formules. Sans abonnement, aucun CV n'est consultable par un tiers.
- Privé par défaut ; partage activé explicitement (`isPublic` / `publicSlug`, déjà en base).
- Page publique en `noindex, nofollow`, pensée mobile-first à partir des données du CV (pas d'affichage du PDF).
- QR code généré côté client, sans coût.
- Bonus selon la formule à définir : URL personnalisée, QR personnalisé, boutons d'action (appeler, LinkedIn, PDF d'origine), masquage des coordonnées.

## 6. Garde-fous & rentabilité

### 6.1 Garde-fous live

- Modale si le même CV a été téléchargé il y a moins de 10 minutes.
- Plafond de **3 téléchargements par 24 h glissantes et par CV**.
- Débit uniquement après génération réussie du PDF.
- Toujours un seul export en cours par CV.

### 6.2 Scénario du pire (abonné Standard)

Abonné 6 mois (67 € payés d'avance, soit 11,17 €/mois), 5 CV (2 de la formule + 3 achetés), chacun téléchargé 3 fois par jour pendant 30 jours : **450 PDF/mois**.

| Poste | Montant mensuel |
|---|---|
| Revenu amorti | + 11,17 € |
| Frais Stripe (1,5 % + 0,25 € sur 67 €, lissés sur 6 mois) | − 0,21 € |
| Browserless (450 PDF × ~0,003 €) | − 1,35 € |
| **Marge brute** | **≈ + 9,61 € (86 %)** |

> ⚠️ Tarifs Browserless à revérifier : leurs unités sont a priori comptées en temps de navigateur, pas au PDF.

## 7. Risques

| Risque | Impact | Réponse |
|---|---|---|
| Échec ou timeout PDF | Élevé (image) | Export asynchrone, débit seulement en cas de succès |
| Abus de l'IA | Moyen (facture API) | Import sous quotas glissants, autres fonctions payées en crédits |
| Scraping des templates / clics répétés | Moyen | Plafond journalier par CV, un seul export actif par CV |
| Remboursements | Faible | Reprise automatique des crédits non consommés ; CGV à faire valider (rétractation sur service numérique) |
| Fuite de données (RGPD) | Élevé (juridique) | Suppression de compte en cascade, pages légales, CV en ligne privé par défaut et non indexé, statistiques admin sans données personnelles |

## 8. Roadmap (résumé)

| Version | Contenu principal |
|---|---|
| V1 | Finition : header split, astuces, footers logo, garde-fous téléchargement, lettre de motivation, RGPD minimum, gel de l'admin |
| V2 | Catalogue de templates, fiche métier / comparaison, DnD 3 zones |
| V3 | Stripe (templates, slots), brouillon invité + paywall, Browserless, templates premium et options réservées |
| V4 | Abonnements (crédits mensuels, cadeaux), CV en ligne + QR code |
| Parking | Suivi de candidatures |

Détail et suivi : [`docs/archive/v1-roadmap.md`](./docs/archive/v1-roadmap.md) et `TODO.md`.

## 9. Décisions en attente

- [ ] Pack Pro : son intérêt face au Premium Plus 1 mois
- [ ] Stratégie des templates premium : lesquels, prix, crédits inclus
- [ ] Bonus du CV en ligne selon la formule
- [ ] CGV : rétractation et remboursement
