# Configuration layout / headers CV

Doc **vérifiée dans le code** (pas de cible produit inventée).  
Sources : `cvTemplate.schema.ts`, layouts 2 cols / 1 col, `HeaderRegister`, seeds `prisma/seedDatas/cv-template/`.  
Inventaire catalogue + convention typo seed (`defaultTokens`, presets header) : [`cv-templates-catalog.md`](./cv-templates-catalog.md).

---

## 1. `pageLayout` (composant de page)

Chemin form : `layoutGeneral.defaultStyles.components.pageLayout`  
Enum schema : `OneColumnModel` | `OneColumnWithLeftBar` | `TwoColumnCenter` | `TwoColumnSideBar`

| Valeur | Register | Colonnes module | Largeurs grille | DnD col 0 |
|--------|----------|-----------------|-----------------|-----------|
| `OneColumnModel` | `OneColumnModel` | `column: 0` seulement | 1 flux | — |
| `TwoColumnSideBar` | `TwoColumnSideBar` | `0` / `1` | **3/8 + 5/8** | types `SIDEBAR_ALLOWED` seulement |
| `TwoColumnCenter` | `TwoColumnCenter` | `0` / `1` | **4/8 + 4/8** (50/50) | **libre** (toute section) |
| `OneColumnWithLeftBar` | **pas dans** `PageLayoutRegister` | — | — | clé schema orpheline |

`sidebarSide` (`left` | `right`) : inverse l’ordre CSS des 2 colonnes (UI dock visible pour `TwoColumnSideBar` **et** `TwoColumnCenter`).

---

## 2. `headerPlacement` (où le header est rendu)

Chemin : `layoutGeneral.layout.headerPlacement`  
Enum : `top` | `sidebar` | `split` — **figé par le template** (pas d’input dock dédié).

Effet **uniquement** dans les layouts 2 colonnes (`TwoColumnSideBar` / `TwoColumnCenter`).  
`OneColumnModel` ignore cette valeur : il rend toujours un header **mono** (`resolveMonoHeaderEntry`) en tête de page.

| Valeur | Rendu page 1 | Résolution |
|--------|--------------|------------|
| `top` | Bandeau **pleine largeur** au-dessus de la grille | `resolveMonoHeaderEntry(sectionHeader)` |
| `sidebar` | En tête de la **colonne 0** | idem mono |
| `split` | Slot sidebar + slot main | `resolveSplitHeaderEntry(sectionHeader)` → `.Sidebar` + `.Main` |

Mesures pagination : `utils/cvHeaderPlacement.ts` (`HEADER_TOP_ID`, `HEADER_SIDEBAR_ID`, `HEADER_*_SPLIT_*`).

---

## 3. `sectionHeader` + `HeaderRegister`

Chemin : `layoutGeneral.defaultStyles.components.sectionHeader`

Convention de nommage : **`Header[Placement]N`** pour les headers récents — `HeaderSplitOne`, `HeaderSplitTwo`, `HeaderSidebarOne`, `HeaderSidebarTwo` ; futurs `HeaderTop*`.

**Décision (2026-09-29, précisée 2026-10-07)** : **pas de renommage massif** de `HeaderOne`…`Four`.

- `HeaderFive` a été renommé en `HeaderSidebarOne` (sans alias : pas de données prod, re-seed).
- Nouveaux headers → convention `Header[Placement]N` uniquement.
- Legacy `HeaderOne`…`Four` **conservés** ; `headerPlacement` + `kind` portent le sens.
- Pourquoi pas `HeaderTop*` : One…Four ne forment pas une famille `top` homogène.

Registre unifié (`HeaderRegister`) : chaque clé = `{ kind: "mono", Component }` **ou** `{ kind: "split", Sidebar, Main }`.

| Clé | kind | Contenu vérifié | Placement attendu |
|-----|------|-----------------|-------------------|
| `HeaderOne` | mono | Photo + titre/sous-titre + contacts grille 3 cols | `top` (souvent) |
| `HeaderTwo` | mono | Titre cadré centré, contacts en ligne (`|`), permis coin droit | `top` |
| `HeaderThree` | mono | Photo + nom/prenom/sous-titre + contacts colonne | `top` |
| `HeaderFour` | mono | Bandeau couleur + nom/prenom + contacts | `top` |
| `HeaderSidebarOne` | mono | Colonne : nom → photo → intitulé → contacts | `sidebar` (Frankfurt, Genoa, Milan, Naples, Singapore, Toronto) |
| `HeaderSidebarTwo` | mono | Colonne : photo → nom → intitulé → contacts | `sidebar` (Bilbao, Bruges, Brussels, Copenhagen, Glasgow, Porto) |
| `HeaderSplitOne` | **split** | Sidebar : photo + contacts · Main : nom/prénom + intitulé + trait | **`split`** (Berlin) |
| `HeaderSplitTwo` | **split** | Sidebar : photo seule · Main : nom/prénom + intitulé + trait + contacts | **`split`** (Amsterdam, Rotterdam, Dublin, Antwerp, Cologne, Ghent) |
| `HeaderSidebarThree` | mono | Colonne : bandeau couleur pleine largeur de colonne (nom blanc, bas bombé, fond élargi + masqué, annule le padding de colonne) → photo cerclée à cheval → intitulé → contacts | `sidebar` (Seville, premium) |
| `HeaderSplitThree` | **split** | Sidebar : photo sur formes décoratives (cercles) + contacts · Main : grand nom + intitulé en pastille ajustée au texte (largeur mesurée ligne par ligne, `SubTitlePill`) | **`split`** (Valencia, premium) |
| `HeaderTopOne` | mono | Photo (à gauche, ou à droite avec `photoSide: "right"`), nom + intitulé et **description** (avec `layout.descriptionInHeader`, même champ que la section « Description » qui est alors masquée), puis une rangée de contacts pleine largeur : adresse, e-mail, téléphone, âge, permis (un contact vide disparaît, les autres se répartissent la largeur) | **`top`** (Venice, premium) |
| `HeaderTopTwo` | mono | Header `top` à carte : la photo ronde est centrée dans une zone de la largeur de la sidebar (`calc(37.5% - 15px)`), la **carte arrondie** (couleur du CV en nuance `-300`, texte noir) démarre à `HEADER_TOP_TWO_CARD_REACH` (−45 px) du centre de la photo et passe sous elle sur ~30 px ; nom en capitales + intitulé à gauche, 5 coordonnées **sans icône** (téléphone, e-mail, adresse, âge, permis) empilées à droite. Le texte démarre au début de la grande colonne. Sans photo : carte pleine largeur. Constantes dans `HeaderTopTwoContainer.tsx`. |
| `HeaderSplitNine` | **split** | Un **bandeau de couleur traverse la page** : le slot de la grande colonne le dessine du centre de la photo jusqu'à la sidebar (franchit l'écart de 24 px), le slot de la sidebar le prolonge jusqu'au bord de la page ; le fond de la sidebar continue au-dessus du bandeau (aucun bloc ne le recouvre, sinon le nom blanc qui déborde sur la sidebar deviendrait illisible). Les deux slots annulent le padding de colonne (`--page-pad`) et se placent en px depuis le coin de la colonne (`HEADER_SPLIT_NINE`). Nom + intitulé blancs dans le bandeau, par-dessus la sidebar (`z-10`) ; photo de 240 px qui chevauche le bandeau (`z-20`) ; sidebar : titre encadré « Contact » + coordonnées à icônes de la couleur du bandeau. Prévu pour `sidebarSide: "right"` | **`split`** (Santiago, premium) |
| `HeaderSplitEight` | **split** | Sidebar : coordonnées sans icône en haut à gauche (marge droite calculée pour s'arrêter avant la photo, bloc au moins aussi haut que la photo) · Main : photo carrée arrondie **à cheval sur la jonction des colonnes** (marge gauche négative = demi-photo + demi-écart de 24 px, `z-10` pour passer au-dessus du fond de la sidebar), prénom puis NOM sur deux lignes, intitulé en capitales | **`split`** (Bogota, premium) |
| `HeaderSplitSeven` | **split** | Sidebar : photo centrée puis contacts **empilés** (icône centrée au-dessus de la valeur, variante `stacked` de `HeaderContactCell`, sans titre ; une cellule vide disparaît au PDF) · Main : prénom et nom sur deux lignes dans la police du rôle « titre » (display), une étoile `StarOrnament` à droite de chaque ligne, intitulé | **`split`** (Accra, premium) |
| `HeaderSplitSix` | **split** | Sidebar : coordonnées seulement (téléphone, e-mail, lieu, âge / permis) · Main : prénom (léger) puis nom (gras) sur deux lignes, le nom de famille traversé à moitié par un trait de la couleur du CV **avec la nuance de la sidebar** (`headerSplitSixStripeToken`), épais de 17 px (`HEADER_SPLIT_SIX_STRIPE_HEIGHT_PX`), qui part du bord de la sidebar (`HEADER_SPLIT_SIX_STRIPE_BLEED_PX` = 24, l'écart entre colonnes), intitulé en capitales espacées, photo à droite | **`split`** (Quito, premium) |
| `HeaderSplitFour` | **split** | Sidebar : photo, puis contacts descendus de 70 px (`HEADER_SPLIT_FOUR_CONTACTS_TOP_GAP_PX`, sous le triangle d'accent) · Main : nom + intitulé dans un bandeau gris clair qui déborde de 12 px à gauche (`HEADER_SPLIT_FOUR_BAND_BLEED_PX`), barre d'accent de la couleur principale posée sur le trait de colonne (fond du bandeau en `z-index: -2`, sous le décor — suppose une colonne main avec décor) | **`split`** (Rome, premium) |

Helpers :

- `resolveMonoHeaderEntry` — fallback `HeaderOne` si clé absente ou entrée split
- `resolveSplitHeaderEntry` — fallback `HeaderSplitOne` si clé absente ou entrée mono

Ainsi un mismatch seed (clé mono + `split`, ex. `HeaderSidebarOne`) ne casse pas le rendu : le layout split retombe sur `HeaderSplitOne`. **Le seed doit quand même être cohérent.**

---

## 4. Autres champs `layout` utiles

| Champ | Effet vérifié |
|-------|----------------|
| `columns` | Métadonnée layout ; le vrai découpage UI = `pageLayout` + `module.column` |
| `withPhoto` / `stylePhoto` / `photoSide` / `lockPhotoSide` | Photo header ; dock `GeneralPhoto`. `stylePhoto` : `circle`, `flat`, `rounded`, **`diamond`** et **`bubble`** (cercle dont le coin bas-gauche est cassé — réservés aux templates, absents du dock ; boîte = `size × √2` pour la même surface qu'un carré, découpe `clip-path`) |
| `photoBorder` | `{ color, shade?, width }` optionnel : bordure de la photo (toutes formes ; token de thème, 1 à 24 px, défaut couleur principale + 3 px). Lue par `PhotoField` ; sur un losange l'image est retirée de `bordure × √2` pour une épaisseur régulière. Athens (losange or), Rome (bulle, bordure blanche) |
| `sidebarTheme` | Fond + fg de la **colonne 0** (2 cols) via CSS token — omis = pas de fond teinté |
| `marge` / `space` | Padding page / espacement sections |
| `pageAccent` | Ex. `leftBand` → dégradé fond page |
| `sidebarFooter` | `boolean` (défaut `false`) — **ancien** réglage, conservé pour la rétrocompatibilité : lu comme un décor `sidebarArcFooter` (sidebar, dernière page) par `effectiveDecor`. Seville l'utilise encore ; le nouveau mécanisme est `decor` (§4c) |
| `contactsStyle` | `inline` (défaut) ou `labeled` — rangée de contacts de `HeaderTopOne` : `inline` = icône + valeur sur une ligne ; `labeled` = chaque contact sur **deux lignes** (cellule `HeaderContactCell` : titre « Adresse / E-mail / Téléphone / Âge (ou Naissance) / Permis » au-dessus de la valeur, icône à gauche alignée en haut). Une cellule vide disparaît à l'impression. Lima, Venice |
| `descriptionInHeader` | `boolean` (défaut `false`) — la description est saisie dans le header (`HeaderTopOne`), fixe et hors glisser-déposer. La section « Description » n'est alors **ni rendue** dans les colonnes (`buildItemUse`, option `descriptionInHeader`) **ni proposée** dans le menu d'ajout (`modulesForAddMenu`) ; ses données (`datas.description`) restent les mêmes. Le module `description` reste dans la structure du template, inactif, pour porter ses réglages de texte. Venice |
| `decor` | Liste de **décors de page** (6 max, `[]` par défaut) : triangles de coin, traits de colonne, pied de sidebar… — voir §4c |
| `titleSection.*` | Style des titres de sections ; `letterSpacing: "wide"` aère les lettres (`tracking-[0.18em]`, sur le conteneur et sur le champ) — Quito |
| `typography` | Familles de polices (rôles) + deuxième police premium — voir §4b |

### 4b. Typographie et deuxième police

Chemin : `layoutGeneral.layout.typography`. Variables CSS : `getCvTypographyVars` (`utils/utilsCv/font.ts`).

- `fontFamily` : police choisie par l’utilisateur (catalogue `FONT_CATALOG`, 20 polices) → `--cv-font-body`.
- `roles.*` (`headerTitle`, `headerSubTitle`, `sectionTitle`, `accent`) : polices propres au template ; un rôle garde sa police s’il diffère du corps du template, sinon il suit celle de l’utilisateur.
- **Deuxième police (option premium)** : `secondaryFont` (catalogue `SECONDARY_FONT_CATALOG`, 15 polices originales dont manuscrites) + `secondaryFontTargets` (`headerTitle` = le nom seul, `headerSubTitle`, `sectionTitle`). Elle remplace la police des seuls rôles ciblés, **jamais** le corps. Sans cible : appliquée nulle part.
- **Police imposée par un template** : les rôles `headerTitle`, `headerSubTitle`, `sectionTitle` et `accent` du template peuvent désigner une police du catalogue de base **ou du catalogue secondaire** (`templateRoleFontSchema`, `RoleFontSlug`) ; le corps reste dans le catalogue de base. Un rôle égal au corps du template suit la police de l'utilisateur. Poiret One (display, `--font-poiretOne`) est au catalogue secondaire : Accra l'utilise pour le nom et les titres.
- Les headers appliquent les rôles via `HeaderTitleFont` / `HeaderSubTitleFont` (`headers/utils/roleFont.tsx`, `display: contents`, sans effet de mise en page) ; `TitleSectionContainer` utilise `--cv-font-sectionTitle`.
- Ajouter une police : l’ajouter au schéma (`secondaryFontSlugSchema`), au catalogue (`font.ts`), à `src/styles/cvFonts.ts` et à `pages/_app.tsx` (un test vérifie que catalogue et schéma concordent).
- Gating : `secondaryFont` n’est permis que si le template l’autorise — voir [`business-rules.md`](./business-rules.md) « Options premium ».

### 4c. Décors de page (`layout.decor`)

Couche de formes **derrière le contenu**, définie par le template (seed) et copiée dans le `layoutGeneral` de chaque CV. Schéma : `decorItemSchema` (`cvTemplate.schema.ts`) ; logique pure : `utils/cvDecor.ts` ; rendu : `kit-dnd/shared/decor/CvDecorLayer.tsx` ; branchement : hook `useCvDecor`, `CvPageShell` (zone « page »), `ColumnDropZone` (zones « sidebar » / « main »).

| Champ | Valeurs / effet |
|-------|-----------------|
| `kind` | `cornerTriangle` (triangle plein dans un coin), `columnRule` (trait vertical sur le bord gauche / droit de la zone), `sidebarArcFooter` (pied de sidebar creusé d'un arc), `svgShape` (forme SVG du catalogue `svgShapeCatalog.ts`, clé dans `shape` — liste fermée `DECOR_SHAPE_KEYS`, aucun SVG fourni par l'utilisateur ; `size` = largeur en px, la hauteur suit le rapport du dessin ; ancrée dans un **coin**, les autres coins par symétrie ; voir ci-dessous « Formes SVG »), `footerBand` (bandeau de couleur en bas de page, hauteur = `size`, 14 px par défaut ; dessiné **devant** les fonds de colonne — couche `front` de `CvPageShell`, sous la signature — et il occupe le bas de page : la signature retombe sur « Sobre »). Types ajoutés **au fil des templates** qui en ont besoin |
| `zone` | `page` (sous les fonds de colonne), `sidebar` (colonne 0) ou `main` (colonne 1) : le décor est rendu **dans** la colonne. En 1 colonne, seule la zone `page` s'affiche |
| `pages` | `first`, `last` ou `all` (par défaut) |
| `anchor` | `top-left`, `top-right`, `bottom-left`, `bottom-right` (triangle) ; `left` / `right` (trait) ; `bottom` (pied de sidebar). Ancrage incompatible avec le type → rien n'est dessiné |
| `color` + `shade` | Token de thème (`primaryColor`, `gray`, `black`, `white` + nuance), **jamais** de valeur CSS libre. `primaryColor` sans nuance = couleur du CV |
| `size` | px, 1 à 600 : côté du triangle, épaisseur du trait. Absent : triangle 190, trait 3 |
| `growWithMargin` | Triangle : `size` vaut pour la marge « sm » et on ajoute l'écart de la marge réelle (`--page-pad` − 2rem) : la photo garde la même place sur le triangle |
| `offset` | px, −48 à 48 : décalage horizontal (négatif = gauche). Un trait peut déborder dans l'écart de 24 px entre les colonnes |
| `offsetY` | px, −48 à 48 : décalage vertical (négatif = vers le haut). Sert à descendre ou remonter une forme (ex. le panneau `rounded-panel` sous un header) |
| `padTop` | px, 0 à 96 : espace ajouté en haut de la colonne (zone `sidebar` ou `main`), au-dessus du contenu, sur les pages du décor. La pagination le retire de la hauteur utile (ex. Nairobi : 24 px pour que le contenu ne colle pas au haut du panneau) |
| `fitContent` | `svgShape` de la sidebar seulement, forme avec `stretchY` au catalogue : le panneau prend la largeur de la colonne et la hauteur de son contenu (plus `padTop` en haut et en bas), donc suit la marge de page et la longueur de la sidebar. La forme est rendue en trois tranches (chapeaux fixes, bande `stretchY` étirée) pour ne pas déformer les arrondis (ex. Nairobi) |
| `opacity` | 0 à 1 |

Règles de fonctionnement :

- **Ordre de peinture des colonnes** : dans la grille, les colonnes sont peintes dans l'ordre de `order` (pas du DOM) : la sidebar à droite (`order-2`) passe **après** la grande colonne. Une colonne à décor reçoit donc `z-[1]` (`ColumnDropZone`), sinon la sidebar recouvrirait le contenu qui déborde de la grande colonne (nom de `HeaderSplitNine`). Un élément qui déborde d'une colonne sans décor doit avoir son propre `z-index` (cas de la photo de `HeaderSplitEight`).
- **Empilement** : la couche est le premier enfant du conteneur, en `z-index: -1`. Le conteneur devient `relative isolate` **seulement s'il porte un décor** : le décor passe alors devant le fond de la colonne mais derrière son texte. Un élément en `z-index: -2` dans la même colonne passe sous le décor (fond du bandeau de `HeaderSplitFour`).
- **Pagination** : un décor qui mord sur le contenu réserve de la hauteur dans sa colonne (`decorReservePx`, aujourd'hui seulement `sidebarArcFooter` : 96 px, sur toutes les pages). Les triangles et traits ne réservent rien.
- **Signature** (« Édité sur originalcv.fr » + logo, `CvSignature`) : toujours au-dessus du décor, retirée seule à l'export payant (le décor reste). Si le décor occupe le bas de page (triangle d'un coin bas, pied de sidebar : `decorOccupiesBottom`), l'habillage de signature choisi à l'export (« Bande », « Angles ») retombe sur « Sobre » (`resolveSignatureVariant`).
- **Rétrocompatibilité** : un layout sans `decor` reste valide (`[]`) ; `sidebarFooter` est converti par `effectiveDecor`.
- **Pas de gating** : le décor n'est pas une option premium (pas dans `premiumOptions.ts`). Un CV enregistré accepte tout `decor` valide du schéma ; la valeur premium d'un template reste portée par le téléchargement verrouillé.
- Exemple : Rome (`two-columns/rome.ts`) — triangle haut de sidebar (page 1, 270 px, suit la marge), triangle bas-droit (toutes pages, 120 px), trait gris à gauche du main (toutes pages, décalé de −12 px).

**Formes SVG (`kind: "svgShape"`)** — fonds en vagues, masses arrondies, etc. Même principe que le logo : le SVG est **intégré** dans la page (pas une image), ses couleurs sont des variables dérivées de celle du CV, donc il fonctionne à l'écran, dans la galerie et dans le PDF.

- **Catalogue** : `kit-dnd/shared/decor/svgShapeCatalog.ts` (une forme = `viewBox`, coin « natif », tracés `d` rangés par emplacement de couleur) ; les clés autorisées sont dans `services/schemas/decorShapes.ts` (un test vérifie que les deux listes concordent).
- **Emplacements de couleur** : `1` = couleur du décor (couleur du CV + `shade`), `2` = mélange à 55 % avec du blanc, `3` = mélange à 25 %, `"white"` = blanc. Les tracés se dessinent dans l'ordre (le dernier au-dessus). Choisir la nuance du décor (ex. `-100`) règle la clarté de l'ensemble.
- **Coin** : une forme est dessinée pour un coin (par convention le haut-droit) ; ancrée dans un autre coin, elle est retournée automatiquement. Ancrage « bord » (top, left…) : rien n'est dessiné. Un décor `svgShape` ancré en bas occupe le bas de page (la signature passe en « Sobre »).
- **Formes actuelles = provisoires** (`wave-duo`, `wave-band`, `blob-corner`, `arch-panel`, `rounded-panel`, dessinées à la main ; `rounded-panel` = panneau flottant de sidebar (338 × 700, coins droits arrondis, étirable entre les arrondis avec `fitContent` ; Nairobi) ; `arch-panel` = panneau de sidebar 338 x 1300 px à poser dans la zone `sidebar`, il remplace le fond de colonne) : à remplacer par les SVG finaux **en gardant la clé** (les templates ne changent pas).
- **Ajouter ou remplacer une forme depuis Illustrator** :
  1. Dessiner la forme pour un coin, en **aplats** : pas de dégradé, de filtre, de masque, de texte ni de contour (convertir les contours en formes), pas d'image intégrée.
  2. Un ton = un calque de couleur : principal (1), clair (2), très clair (3), blanc. Noter la correspondance couleur → emplacement.
  3. Exporter en SVG (Styling : Internal CSS ou Presentation Attributes, 2 décimales) et transmettre le fichier avec cette correspondance.
  4. Reporter le `viewBox` et les tracés dans le catalogue, et la clé dans `decorShapes.ts` (nouvelle forme) ; relancer les tests.
- **Exemple** : Lima (`two-columns/lima.ts`) — `wave-duo` (420 px) en haut à droite et en bas à gauche, toutes pages, nuance `-100` de la couleur du CV. `wave-band` et `blob-corner` restent au catalogue, inutilisés pour l'instant.

Modules : `column: 0 | 1` = sidebar | main.

DnD vers colonne 0 — **uniquement** `TwoColumnSideBar` (`sidebarColumn: 0`) : types `SIDEBAR_ALLOWED` (`language`, `tag`, `socialMedia`, `passion`, `prize`, `expertise`, `stat`) — source : `cvSectionMove.ts`.  
`TwoColumnCenter` : **pas** de restriction — toute section peut aller en col 0 ou 1.

---

## 5. Checklist seed 2 colonnes

1. `pageLayout` : `TwoColumnSideBar` (3/8+5/8) **ou** `TwoColumnCenter` (50/50).  
2. Coupler `headerPlacement` + `sectionHeader` :
   - mono (`HeaderOne`…`Four`, `HeaderSidebarOne`, `HeaderSidebarTwo`…) → `top` ou `sidebar`
   - split (`HeaderSplitOne`, `HeaderSplitTwo`…) → **`split`**
3. `sidebarTheme` seulement si la colonne 0 doit être teintée.  
4. Modules : seed initial libre ; sur **SideBar**, préférer contenus longs en `column: 1` (DnD restreignera ensuite) ; sur **Center**, n’importe quelle colonne.
