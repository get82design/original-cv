---
name: Templates premium V3 — décors, headers, admin capabilities
overview: Passer de 2 à ~10 templates premium inspirés de 14 modèles de référence. Socle commerce (seed non destructif, admin capabilities), registre de décors par page (fonds, triangles, traits), formes de photo, puis headers un par un. Vignettes en dernier.
todos:
  - id: p0-seed
    content: "Phase 0.1 — Seed templates non destructif (upsert, champs commerciaux préservés) + tests"
    status: completed
  - id: p0-admin
    content: "Phase 0.2 — Écran admin capabilities (service + router + UI + tests)"
    status: completed
  - id: p1-schema
    content: "Phase 1.1 — Schéma layout.decor + rétrocompat sidebarFooter + tests"
    status: completed
  - id: p1-pure
    content: "Phase 1.2 — Module pur cvDecor (résolution par page, réserves, boîtes de colonnes) + tests"
    status: completed
  - id: p1-render
    content: "Phase 1.3/1.4 — CvDecorLayer, formes pilotes, branchement CvPageShell + layouts + pagination"
    status: completed
  - id: p1-signature
    content: "Phase 1.5 — Cohabitation décor / CvSignature"
    status: completed
  - id: p1-pilot
    content: "Phase 1.6 — Template pilote (modèle 1) + vérif visuelle éditeur et PDF sur 2 pages"
    status: completed
  - id: p2-photo
    content: "Phase 2 — Formes de photo (losange, bulle) + bordure — livrée avec Athens (modèle 4) et Rome (modèle 1)"
    status: completed
  - id: p3-headers
    content: "Phase 3 — Headers et templates (9 modèles livrés ; 5, 13, 10 abandonnés pour l'instant)"
    status: completed
  - id: p4-bg
    content: "Phase 4 — Presets de fond choisis par l'utilisateur (2-3 templates), puis vignettes"
    status: pending
isProject: false
---

# Templates premium V3 — plan

Écrit pour le projet Original CV. Règles du dépôt à respecter : **service + schema + router + test obligatoire**, commentaires et erreurs de services en français, diffs focalisés, pas de commit sans demande, rien dans `generated/prisma`.

## 1. Objectif et décisions déjà prises

- Proposer **~10 templates premium** (aujourd'hui : Valencia, Seville), inspirés de 14 modèles de référence (voir §7). On ne les fera pas tous ni à l'identique.
- **Prix unique** pour tous les premium : un seul Price Stripe, collé dans chaque template (`priceCents` + `stripePriceId` portés par chaque template, donc des prix différents restent possibles sans code).
- **Un header premium reste lié à un template premium** (pas d'option « header premium » sur un template gratuit). Si le besoin revient, ce sera une entrée de plus dans `premiumOptions.ts`.
- **Fond / décor** : défini par le template. Modifiable par l'utilisateur **sur 2 ou 3 templates seulement** (Phase 4). Pas de gating premium sur le décor : le template est déjà acheté.
- **Sections** : on réutilise l'existant. On n'en ajoute que 2 transversales si besoin (timeline d'expérience, style de titre).
- **Modèle 10 (Daniel, diagonales)** : gardé dans le plan, à la fin, décision plus tard.
- **Vignettes** : en dernier, quand tous les designs sont figés.

## 2. Ce que le code fait déjà (vérifié)

| Sujet | État |
|---|---|
| Logo + « Édité sur originalcv.fr » | **Existe déjà sur chaque page** : `CvSignature` rendu par `CvPageShell`, 3 habillages (`minimal`, `band`, `corners`), retiré de l'export payant (`data-cv-signature`, `showSignature`). **On n'y touche pas** ; le décor est une couche séparée. |
| Réserve de pagination | `CV_SIGNATURE_RESERVE_PX = 48` ; `sidebarFooter` réserve `SIDEBAR_FOOTER_HEIGHT_PX = 96` dans la colonne 0 |
| Décor | `pageAccent: leftBand`, et `sidebarFooter: boolean` (Seville) : un cas câblé, pas de registre |
| Photo | `stylePhoto` = `circle \| flat \| rounded`, `photoSide` left/right |
| Géométrie | `sidebarSide` left/right existe (modèle 7 possible ; colonne étroite à droite des modèles 11-12 aussi) |
| Sections | 1 à 2 variantes par section ; **aucune timeline** |
| Seed | `deleteTemplates()` puis `createMany` : **le re-seed efface prix, Price Stripe, capabilities, cadeaux** et change les `id` |
| Admin | `updateCatalog` ne gère pas `capabilities` |
| CV | le `layoutGeneral` est **copié dans chaque CV** : tout changement de schéma doit être rétrocompatible (valeurs par défaut) |

## 3. Vocabulaire (pour ne pas se tromper de chose)

- **Logo + « Édité sur Original CV »** : la signature existante, sur chaque page (export gratuit).
- **Triangle de coin** : forme pleine dans un angle de page (haut-gauche et bas-droite du modèle 1).
- **Trait vertical de colonne** : le trait qui sépare ou longe les colonnes de haut en bas (modèles 1, 2, 4, 14). Demandé sur **toutes les pages**. Ce n'est pas la timeline (pastilles sur les expériences, qui est une variante de section).
- **Vagues** : les formes ondulées dans les angles du modèle 12 (pas des traits).
- **Bandeau de pied** : bande de couleur en bas de page (modèles 4 et 7).

Décisions de pages pour le modèle 1 : triangle du bas, trait vertical et signature sur **toutes les pages** ; triangle du haut sur **la première page** (par défaut, à confirmer au pilote).

## 4. Phase 0 — Socle commerce

### 0.1 Seed non destructif

**Pourquoi** : avec 10 premium, resaisir prix et Price Stripe après chaque re-seed est ingérable. Bonus : les `id` de templates deviennent stables.

**Changements** (`prisma/seed.ts`, `prisma/seedDatas/cv-template/`) :

1. Supprimer `deleteTemplates()` du seed complet. Remplacer `buildTemplates()` par un **upsert par `name`** (clé unique existante).
2. Fonction **pure** `buildTemplateSeedWrite(seedTemplate, existing)` qui renvoie `{ create, update }` :
   - `create` : tout (comme aujourd'hui, `isPremium` selon `PREMIUM_SEED_TEMPLATE_NAMES`).
   - `update` : **uniquement** `slug`, `structure`, `defaultStyles`, `styleCategory`, et `isPremium: true` pour les noms de `PREMIUM_SEED_TEMPLATE_NAMES` (le seed ne dé-flague jamais un premium).
   - **Jamais** dans `update` : `priceCents`, `priceCredits`, `stripePriceId`, `capabilities`, `unlockGifts`, `isActive`, `isFeatured`, `sortOrder`.
3. Templates qui ne sont plus dans le seed : **ne pas supprimer** si `cvs`, `unlockedTemplates` ou commandes les référencent ; sinon suppression, avec un log listant les retraits.
4. Nouveau script `seed:templates` (npm) qui ne fait que l'upsert des templates : utilisable sans toucher aux utilisateurs. Le script `seed` complet garde le reset utilisateurs / couleurs / billing et appelle le même upsert.
5. Le seed complet ne tourne pas sur des données réelles pour l'instant (confirmé). On garde quand même 0.1 **en premier** : c'est le gain de confort immédiat, et ça évite de resaisir prix et Price Stripe à chaque re-seed.

**Tests** (`__tests__/seedDatas/`) : l'objet `update` ne contient aucun champ commercial ; `create` pose `isPremium` selon le set ; un nom premium déjà flagué reste premium ; slug stable. Test d'intégration optionnel sur la base de test (`test:db`) : seed deux fois, prix posé entre les deux, prix conservé.

**Docs** : `docs/cv-templates-catalog.md` (ligne « à refaire après chaque re-seed » obsolète), `TODO.md`.

### 0.2 Écran admin `capabilities`

**Modèle** (déjà en base) : `null` = toutes les options premium (template premium), liste = restriction, `[]` = aucune. Ignoré si le template est gratuit.

**Back**
- `adminTemplateService` : `AdminTemplateListItem.capabilities` (`PremiumOptionKey[] | null`, lecture via `getTemplateCapabilities`/parse tolérant : valeur illisible → afficher « illisible » côté UI, pas de crash) ; `AdminTemplateCatalogPatch.capabilities?: PremiumOptionKey[] | null`.
- `updateCatalog` : clés validées par `isPremiumOptionKey` (clé inconnue → `ValidationError` en français), dédoublonnage, `null` → `PrismaNS.DbNull`, tableau → JSON. Ajouter le champ au contrôle « aucun champ à mettre à jour ».
- `admin.router.ts` : `updateTemplateCatalogSchema` étendu avec `z.array(z.enum(PREMIUM_OPTION_KEYS)).nullable().optional()`.

**Front** (`AdminTemplatesPage.tsx`)
- Dans le dialogue d'édition du template : case « Toutes les options (défaut premium) » + une case par option, libellés via `PREMIUM_OPTION_LABELS`. Désactivé avec une note si le template est gratuit.
- Honnêteté : tant que `secondaryFont` est la seule option, l'écran n'a qu'une case. Il sert surtout de préparation pour la suite.

**Tests** : service (null, liste, doublons, clé inconnue rejetée, patch sans autre champ), router (admin seulement), rendu des états côté fonctions pures s'il y en a.

**Comportement à documenter** : un CV existant qui utilise une option que l'admin retire est refusé au save et au download (`OPTION_PREMIUM_LOCKED`), comme aujourd'hui.

### 0.3 Mise en vente des 10 premium

Procédure : étendre `PREMIUM_SEED_TEMPLATE_NAMES` à chaque nouveau template ; poser le Price Stripe commun en admin **une fois** (le seed ne l'écrasera plus).

## 5. Phase 1 — Registre de décors

### Principe

Une **couche décor** derrière le contenu, définie dans `layout.decor` : liste de formes (codées, puis SVG plus tard) avec zone, pages concernées, ancrage, couleur en token. C'est le même mécanisme pour les triangles, les traits verticaux, les vagues, les bandeaux, le dégradé de page, et pour les fonds modifiables de la Phase 4.

### 1.1 Schéma (`src/services/schemas/cvTemplate.schema.ts`)

```ts
decor: z.array(z.object({
  kind: z.enum(["cornerTriangle", "columnRule", "footerBand", "arch", "wave", "pageGradient", "sidebarArcFooter"]),
  zone: z.enum(["page", "sidebar", "main"]).default("page"),
  pages: z.enum(["first", "last", "all"]).default("all"),
  anchor: z.enum(["top-left", "top-right", "bottom-left", "bottom-right", "top", "bottom", "left", "right", "full"]).default("top-left"),
  color: decorColorSchema,        // "primary" | "primary-dark" | "primary-light" | "sidebarBg" | { name, shade }
  size: z.enum(["sm", "md", "lg"]).default("md"),
  opacity: z.number().min(0).max(1).default(1),
})).max(6).default([]),
```

- Valeur par défaut `[]` : les CV déjà enregistrés restent valides.
- **Rétrocompatibilité `sidebarFooter`** : le boolean reste lu comme repli (équivalent à `sidebarArcFooter` en `sidebar`, dernière page). Seville migre vers `decor` au seed. Suppression du boolean seulement après une passe sur les CV stockés.
- Kinds implémentés **au fil des templates** (pas tout d'un coup) : le schéma ne liste que ceux qui existent.

### 1.2 Module pur `src/features/cv-editor/utils/cvDecor.ts`

- `resolveDecorsForPage(layout, pageIndex, pageCount)` : filtre `pages` (`first`/`last`/`all`) et renvoie les décors à rendre.
- `decorReservePx(layout, zone)` : réserve de hauteur déclarée par les décors qui mordent sur le contenu (la réserve du `sidebarArcFooter` reste 96 px, calée sur `SIDEBAR_FOOTER_HEIGHT_PX`).
- `decorsForZone`, `decorSizePx`, `decorColorVar` (couleur en variable de thème, jamais de valeur libre), `cornerTrianglePoints`.
- ~~`columnBox`~~ **abandonné** : un décor de zone `sidebar` / `main` se rend **dans la colonne** (voir §1.3), donc plus besoin de coordonnées de page.
- **Tests** : filtres de pages (1, 2, 3 pages, `last`), réserves, tailles, couleurs, points du triangle.

### 1.3 Rendu

- `CvDecorLayer` (nouveau, `kit-dnd/shared/decor/`) : couche `absolute inset-0` en `z-index: -1`, `pointer-events-none`, **sans** `data-cv-signature` (l'export payant retire la signature, jamais le décor), avec `data-cv-decor` pour les tests.
- **Empilement** : pour qu'un décor soit visible par-dessus le fond d'une colonne mais sous son texte, la couche est le **premier enfant du conteneur** (colonne ou page), qui doit être `relative` et `isolate` (contexte d'empilement ; le `z-index` négatif passe alors devant le fond du conteneur, derrière son contenu). On ajoute `relative isolate` seulement aux conteneurs qui ont un décor, pour ne rien changer ailleurs. Zones `sidebar` / `main` → dans `ColumnDropZone` ; zone `page` → dans `CvPageShell` (sous les fonds de colonne).
- Formes pilotes d'abord : `CornerTriangle`, `ColumnRule`. Puis par template : `FooterBand`, `Arch`, `Wave`, `PageGradient`. `SidebarArcFooter` = portage de `SidebarFooterShape`.
- Couleurs : tokens CSS (`var(--teal-600)`…), jamais de couleur en dur ; fill en `style` inline (le `var()` en attribut SVG n'est pas fiable, comme dans `CvSignature`).

### 1.4 Branchement

- `CvPageShell` : accepter `pageCount` (déjà connu des layouts : `pages.length`) et poser `CvDecorLayer` **avant** `children`.
- `TwoColumnSideBar`, `TwoColumnCenter`, `OneColumnModel` : passer `pageCount` ; remplacer la logique `sidebarFooter` par la réserve calculée via `decorReservePx`.
- Même composant côté éditeur, galerie de modèles (`ModelList`) et impression (`CvPrintDocument`) : le décor doit y apparaître sans code spécifique.

### 1.5 Cohabitation avec `CvSignature` (point de vigilance)

- La signature (logo + mention) reste en bas de chaque page, **au-dessus** du décor (z plus haut).
- Ses habillages `band` et `corners` entreraient en collision avec un décor en bas de page : dès qu'un template pose un décor ancré en bas, forcer l'habillage de la signature à `minimal` pour ce template (règle pure, testée).
- Contraste : le logo du bas-droit peut tomber sur un triangle coloré. À régler au pilote : couleur du logo via `logoTokensForCv` ou ordre mention / logo à inverser par template.
- La réserve de signature (48 px) ne change pas ; un décor n'ajoute de réserve que s'il dépasse.

### 1.6 Pilote : modèle 1 (Baxter) → template **Rome** (code livré, vérif visuelle à faire)

Réalisé : `HeaderSplitFour` (sidebar = slot de `HeaderSplitOne`, main = bandeau gris + barre d'accent), template premium `Rome` (sidebar gris foncé, couleur amber -500, polices Raleway / Montserrat) avec 3 décors : triangle haut de sidebar (page 1), triangle bas-droit (toutes pages), trait de colonne à gauche du main (toutes pages). Simplification : le nom de famille coloré du modèle est abandonné (nom et prénom sont un seul champ). Les triangles ne réservent aucune hauteur : à surveiller si du texte passe sur le triangle du bas.

(Description d'origine ci-dessous.)

### 1.6 Pilote : modèle 1 (Baxter)

Premier template à utiliser `layout.decor` : triangle haut-gauche (page 1), triangle bas-droite (toutes pages), trait vertical (toutes pages), plus le header `HeaderSplitFour` (Phase 3). **Vérifications** : éditeur, galerie, PDF Browserless avec un **CV sur 2 pages** (signature présente, décor présent, pas de contenu sous le triangle du bas).

### 1.7 Tests et docs de la phase

- Tests : schéma (défaut `[]`, rejet d'un kind inconnu, repli `sidebarFooter`), module pur (§1.2), seed (Seville produit toujours le même rendu).
- Docs : `docs/cv-layout-config.md` §4 (nouvelle section « Décors »), `docs/cv-templates-catalog.md`, `docs/business-rules.md` (décor non gaté), `TODO.md`.

### Risques de la phase

- **Pagination** : tout décor qui réduit la hauteur utile doit passer par `decorReservePx`.
- **Parité éditeur / PDF** : arcs et SVG à comparer sur le PDF réel.
- **CV existants** : schéma additif seulement, aucune migration de données dans cette phase.

## 6. Phases suivantes (résumé)

### Phase 2 — Photo

**Clôturée (2026-10-22).** Livré : `stylePhoto: "diamond"` (Athens, modèle 4) et `"bubble"` (cercle au coin bas-gauche cassé, Rome, modèle 1 — l'arche prévue au départ a été jugée peu esthétique), + `photoBorder` (couleur token + épaisseur, toutes formes) lu par `PhotoField`, + décor `footerBand`. Les deux formes sont réservées aux templates (absentes du dock « Photo »). **Non ajoutées** : ellipse, parallélogramme, squircle et la forme du modèle 5 (qui réutilisera la photo carrée agrandie). Le chevauchement avec une jonction ou un bandeau reste géré par chaque header.

### Phase 3 — Headers et templates

**Avancement (2026-10-24)** : 11 premium au seed — modèles 1, 4, 12, 11, 6, 2, 3, 7, 8 livrés (Rome, Athens, Lima, Venice, Quito, Accra, Bogota, Santiago, Nairobi) ; **Phase clôturée (2026-10-26)** : les modèles 5, 13 et 10 sont abandonnés pour l'instant (comme 14 et 9). Polices : option A jugée suffisante. Rome validé visuellement. Timeline d'expérience : **non implémentée** (aucun template ne l'utilise ; Accra a remplacé la timeline du modèle 2 par un décor). Nairobi = modèle 8 : `HeaderTopTwo`, forme `rounded-panel`, décor `offsetY`.

Pour chaque template : header, entrée de seed (tokens de couleur, `isPremium` via `PREMIUM_SEED_TEMPLATE_NAMES`), test registre + seed, vérif PDF sur 2 pages, ligne dans `docs/cv-templates-catalog.md`. Sections existantes réutilisées ; timeline d'expérience ajoutée **une fois** quand le premier modèle qui la demande est traité (1, 2, 4, 10, 13, 14). Polices : suivre la procédure `docs/cv-layout-config.md` §4b (schéma, catalogue, `cvFonts.ts`, `_app.tsx`, test de concordance), polices libres de droits.

### Polices (manuscrites / display)

Existant vérifié (`utils/utilsCv/font.ts`) : `FONT_CATALOG` (20 polices, choix utilisateur), `SECONDARY_FONT_CATALOG` (15 polices, option premium, cibles nom / sous-titre / titres de sections) et `typography.roles.*` (police imposée par le template, typée sur `FontSlug`).

Polices proposées : Pinyon Script, Mea Culpa, Whisper, Engagement, Caramel, Italianno, Ephesis, Bonheur Royale (à confirmer : licence OFL sur Google Fonts pour chacune).

**Décision : option A** (un seul catalogue catégorisé), + **Poiret One** (display, pour Célia) aux 8 manuscrites. Le troisième champ (B) est reporté.

Deux façons de les stocker :

- **A (recommandée) — un seul catalogue, catégorisé** : ajouter les 8 à `SECONDARY_FONT_CATALOG` avec un champ `category` (`display` | `script`) pour grouper le sélecteur. Pas de nouveau champ en base ni dans l'éditeur ; le gating `secondaryFont` existant s'applique tel quel.
- **B — troisième champ** (`scriptFont`, avec sa propre cible, le nom seul) : utile seulement si l'utilisateur doit choisir **en même temps** une manuscrite pour le nom et une autre police pour les titres. Plus de schéma, d'UI, de gating (`premiumOptions.ts`) et de tests. À reporter tant que le besoin n'est pas confirmé.

À prévoir dans tous les cas :

- **Police imposée par le template** (ex. nom en script pour Franck, display pour Célia) : élargir le type des `roles.*` pour accepter aussi les slugs du catalogue secondaire, sans passer par un champ utilisateur.
- Chaque police suit la procédure §4b : schéma (`secondaryFontSlugSchema`), catalogue, `src/styles/cvFonts.ts`, `pages/_app.tsx`, test de concordance.
- Vérifier le poids de chargement (8 polices de plus) et leur présence dans le PDF Browserless ; viser un chargement seulement quand la police est utilisée si l'infra actuelle le permet.
- Célia : sa police de nom est un display fin et élégant, pas une manuscrite. Pas dans ta liste ; pistes libres à tester : Italiana, Poiret One, ou Marcellus (déjà au catalogue).

### Phase 4 — Fonds modifiables et vignettes

- **Presets de fond** sur 2-3 templates : le template déclare `decorChoices` (liste de presets autorisés, vide = non modifiable) ; l'utilisateur en choisit un ; le serveur valide que le preset est dans `decorChoices` (refus sinon). Sélecteur dans l'éditeur. SVG réels déposés dans le catalogue de décors (`kind: "svgImage"`) quand tu les auras.
- **Vignettes** une fois tous les templates arrêtés.

## 7. Les 14 modèles de référence

Numéros dans l'ordre où tu les as envoyés. Décors : P = page, S = sidebar, M = main.

| # | Modèle | Header | Décor / particularité | Effort |
|---|---|---|---|---|
| 14 | Hermione (sidebar sombre, timeline) | `HeaderSplitTwo` + tokens | trait vertical dans le main | faible |
| 9 | Gris à carte arrondie | `HeaderSplitOne` | bande grise en haut | faible |
| 11 | Beige « Métier » | `HeaderOne`/`HeaderThree` (`top`), contacts en ligne | colonne large à gauche (sidebar à droite) | faible |
| 12 | Manon (vagues bleues) | `HeaderOne`, `photoSide: right` | `wave` en haut-droite et bas-gauche, toutes pages | faible-moyen |
| 1 | Baxter (jaune / noir) | **HeaderSplitFour** (nom dans bandeau gris, nom de famille coloré, photo arrondie) | triangle haut (p.1), triangle bas (toutes), trait vertical (toutes) | moyen (pilote) |
| 6 | Victoria (bleu clair) | **HeaderSplitSix** (photo à droite dans le main, nom sur 2 lignes + trait) | titres lettres espacées | moyen |
| 4 | John (losange doré) | variante de `HeaderSplitFour` (photo losange, paragraphe d'intro) | trait doré, `footerBand`, timeline | moyen |
| 2 | Célia (arche beige) | `HeaderSplitThree` sans pastille + police display | `arch` côté sidebar, trait + étoiles, pastilles compétences | moyen |
| 13 | Olivia (beige, bande teintée) | **HeaderTopOne** (bande pleine largeur, photo ellipse, intro) | timeline | moyen |
| 3 | Gris, photo à cheval | **HeaderSplitFive** (photo à cheval sur la jonction) | — | moyen |
| 8 | Christine (carte orange) | **HeaderTopTwo** (carte arrondie nom + contacts, photo à cheval) | sidebar flottante à coins arrondis | **livré : Nairobi** |
| 7 | Kelly (sidebar à droite) | **HeaderSplitSeven** (bandeau pleine largeur du main, photo cerclée à cheval) | `footerBand`, titres en bandeaux | moyen-lourd |
| 5 | Franck (marine / crème, script) | **HeaderSplitEight** (prénom dans la sidebar, nom en script dans le main, photo pleine largeur) | `pageGradient`, police script | lourd |
| 10 | Daniel (diagonales vertes) | **HeaderSplitNine** (diagonales, parallélogramme) | diagonales, timeline | très lourd, en dernier |

**Ordre recommandé** : 14 → 9 → 12 → 1 (pilote du décor) → 6 → 4 → 2 → 13 → 3 → 8 → 7 → 5 → 10.

Fonds modifiables envisagés (2-3) : 12 (vagues), 5 (dégradé), 2 (arche) ; à trancher en Phase 4.

Droits : on s'inspire des structures, on dessine nos formes, icônes et textes ; pas de police payante ni d'illustration reprise telle quelle.

## 8. Points ouverts

Tous tranchés (2026-10-26) :

1. ~~Triangle haut-gauche du modèle 1~~ : première page seulement (`pages: "first"` dans `rome.ts`), validé visuellement.
2. ~~Logo de signature sur le triangle du bas-droit~~ : validé visuellement sur Rome ; l'habillage de signature retombe sur « Sobre » quand le décor occupe le bas de page.
3. ~~Seed sur données réelles~~ : non, mais 0.1 reste la première tâche.
4. ~~Noms et `styleCategory`~~ : villes d'Amérique latine / Afrique ; les 9 nouveaux premium sont dans `templateStyleCategories.ts`.
5. ~~Polices~~ : option A (catalogue unique catégorisé), suffisant pour l'instant ; Poiret One imposée par Accra.
6. ~~Modèle 10 (diagonales)~~ : abandonné pour l'instant (avec 5 et 13).

## 9. Définition de « terminé » par phase

- **Phase 0** : seed rejoué deux fois sans perte de prix ; écran admin capabilities fonctionnel ; tests verts ; docs à jour.
- **Phase 1** : le pilote (modèle 1) s'affiche à l'identique dans l'éditeur, la galerie et le PDF, sur 1 et 2 pages ; Seville inchangé visuellement ; tests verts ; docs à jour.
- **Phases 2-4** : une ligne cochée par template dans `docs/cv-templates-catalog.md` et `TODO.md`, tests de seed et de registre verts.
