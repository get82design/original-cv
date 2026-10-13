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

Helpers :

- `resolveMonoHeaderEntry` — fallback `HeaderOne` si clé absente ou entrée split
- `resolveSplitHeaderEntry` — fallback `HeaderSplitOne` si clé absente ou entrée mono

Ainsi un mismatch seed (clé mono + `split`, ex. `HeaderSidebarOne`) ne casse pas le rendu : le layout split retombe sur `HeaderSplitOne`. **Le seed doit quand même être cohérent.**

---

## 4. Autres champs `layout` utiles

| Champ | Effet vérifié |
|-------|----------------|
| `columns` | Métadonnée layout ; le vrai découpage UI = `pageLayout` + `module.column` |
| `withPhoto` / `stylePhoto` / `photoSide` / `lockPhotoSide` | Photo header ; dock `GeneralPhoto` |
| `sidebarTheme` | Fond + fg de la **colonne 0** (2 cols) via CSS token — omis = pas de fond teinté |
| `marge` / `space` | Padding page / espacement sections |
| `pageAccent` | Ex. `leftBand` → dégradé fond page |
| `sidebarFooter` | `boolean` (défaut `false`) — décor de fin de CV en bas de la **sidebar**, **dernière page seulement** (`SidebarFooterShape` : fond foncé creusé par un arc de la couleur de la colonne). `TwoColumnSideBar` uniquement. Réserve `SIDEBAR_FOOTER_HEIGHT_PX` (96) dans la pagination de la colonne 0 (toutes pages). Seville |
| `titleSection.*` | Style des titres de sections |
| `typography` | Familles de polices (rôles) + deuxième police premium — voir §4b |

### 4b. Typographie et deuxième police

Chemin : `layoutGeneral.layout.typography`. Variables CSS : `getCvTypographyVars` (`utils/utilsCv/font.ts`).

- `fontFamily` : police choisie par l’utilisateur (catalogue `FONT_CATALOG`, 20 polices) → `--cv-font-body`.
- `roles.*` (`headerTitle`, `headerSubTitle`, `sectionTitle`, `accent`) : polices propres au template ; un rôle garde sa police s’il diffère du corps du template, sinon il suit celle de l’utilisateur.
- **Deuxième police (option premium)** : `secondaryFont` (catalogue `SECONDARY_FONT_CATALOG`, 15 polices originales dont manuscrites) + `secondaryFontTargets` (`headerTitle` = le nom seul, `headerSubTitle`, `sectionTitle`). Elle remplace la police des seuls rôles ciblés, **jamais** le corps. Sans cible : appliquée nulle part.
- Les headers appliquent les rôles via `HeaderTitleFont` / `HeaderSubTitleFont` (`headers/utils/roleFont.tsx`, `display: contents`, sans effet de mise en page) ; `TitleSectionContainer` utilise `--cv-font-sectionTitle`.
- Ajouter une police : l’ajouter au schéma (`secondaryFontSlugSchema`), au catalogue (`font.ts`), à `src/styles/cvFonts.ts` et à `pages/_app.tsx` (un test vérifie que catalogue et schéma concordent).
- Gating : `secondaryFont` n’est permis que si le template l’autorise — voir [`business-rules.md`](./business-rules.md) « Options premium ».

Modules : `column: 0 | 1` = sidebar | main.

DnD vers colonne 0 — **uniquement** `TwoColumnSideBar` (`sidebarColumn: 0`) : types `SIDEBAR_ALLOWED` (`language`, `tag`, `socialMedia`, `passion`, `prize`, `expertise`).  
`TwoColumnCenter` : **pas** de restriction — toute section peut aller en col 0 ou 1.

---

## 5. Checklist seed 2 colonnes

1. `pageLayout` : `TwoColumnSideBar` (3/8+5/8) **ou** `TwoColumnCenter` (50/50).  
2. Coupler `headerPlacement` + `sectionHeader` :
   - mono (`HeaderOne`…`Four`, `HeaderSidebarOne`, `HeaderSidebarTwo`…) → `top` ou `sidebar`
   - split (`HeaderSplitOne`, `HeaderSplitTwo`…) → **`split`**
3. `sidebarTheme` seulement si la colonne 0 doit être teintée.  
4. Modules : seed initial libre ; sur **SideBar**, préférer contenus longs en `column: 1` (DnD restreignera ensuite) ; sur **Center**, n’importe quelle colonne.
