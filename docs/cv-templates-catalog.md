# Catalogue templates (inventaire seed)

Doc **vivante** : à mettre à jour à chaque nouveau template seedé.  
Sources code :

- structure / layout : `prisma/seedDatas/cv-template/` → `seedTemplates` (`index.ts`)
- typo : `prisma/seedDatas/themeTokens.ts` + presets `headerTokenDefaults.ts`  
Config layout / headers UI : `[cv-layout-config.md](./cv-layout-config.md)`.

**Workflow actuel (pré-prod)** : on crée / itère les templates via **seeds** (`defineTemplate` + re-seed), pas via un builder admin.  
**Admin** `/admin/templates` : flags catalogue seulement (`isActive`, `isPremium`, prix, `stripePriceId`, featured, sort, unlock gifts, `capabilities`) — **pas** de création de structure / layout / modules.

### `variant` (sections)

`defineTemplate({ variant })` → `buildComponents` : `1` = `Section*One`, `2` = `Section*Two`.

- `variant: 2` : réservé aux CV `OneColumnModel`
- **2 colonnes** (`TwoColumnSideBar` / `TwoColumnCenter`) : toujours `variant: 1`

Rule agent : `.cursor/rules/11-cv-templates-seed.mdc`.

---



## Typo seed (`themeTokens` + presets header)


| Fichier                                      | Rôle                                               |
| -------------------------------------------- | -------------------------------------------------- |
| `themeTokens.ts` → `defaultTokens`           | Base typo (ex-`classiqueTokens`)                   |
| `themeTokens.ts` → `defineTokens(overrides)` | Deep-merge partiel sur `defaultTokens`             |
| `headerTokenDefaults.ts`                     | Preset **header only** par `sectionHeader`         |
| `mergeTokenOverrides(...)`                   | Empile preset + deltas sans écraser un rôle entier |


**Convention** : le thème d’un template part du preset qui correspond à son `sectionHeader`, puis n’écrit que les deltas (sections, corps, variantes).

```ts
// Ex. Kyoto (HeaderOne)
export const kyotoTokens = defineTokens(
  mergeTokenOverrides(headerOneTokenDefaults, {
    sectionTitle: { colorSelect: "black" },
  }),
);
```


| Preset                          | `sectionHeader`  | Templates (seed)                                                                        |
| ------------------------------- | ---------------- | --------------------------------------------------------------------------------------- |
| `headerOneTokenDefaults`        | HeaderOne        | Florence, Geneva, Helsinki, Kyoto, Stockholm, Vienna                                    |
| `headerTwoTokenDefaults`        | HeaderTwo        | Krakow, Nara, Oslo*, Prague, Reykjavik                                                  |
| `headerThreeTokenDefaults`      | HeaderThree      | Budapest, Denver, Lisbon, Seoul, Shenzhen                                               |
| `headerFourTokenDefaults`       | HeaderFour       | Austin, Barcelona, Chicago, Eindhoven, Madrid, Oxford, Portland, Tallinn, Tokyo, Zurich |
| `headerSidebarOneTokenDefaults` | HeaderSidebarOne | Frankfurt, Genoa, Milan, Naples, Singapore, Toronto                                     |
| `headerSidebarTwoTokenDefaults` | HeaderSidebarTwo | Bilbao, Bruges, Brussels, Copenhagen, Glasgow, Porto                                    |
| `headerSplitOneTokenDefaults`   | HeaderSplitOne   | Berlin, Bordeaux, Hamburg, Lyon, Munich, Seattle                                        |
| `headerSplitTwoTokenDefaults`   | HeaderSplitTwo   | Amsterdam, Antwerp, Cologne, Dublin, Ghent, Rotterdam                                   |
| `headerSidebarThreeTokenDefaults` | HeaderSidebarThree | Seville (premium) |
| `headerSplitThreeTokenDefaults` | HeaderSplitThree | Valencia (premium) |
| `headerSplitFourTokenDefaults` | HeaderSplitFour | Rome (premium) |


 Oslo : preset HeaderTwo + overrides historiques (`weightSelect: "md"` titre, sous-titre plus gros).  
⚠️ Ne pas faire `{ ...preset, headerTitle: { textAlign: "center" } }` — ça **remplace** tout le bloc ; utiliser `mergeTokenOverrides`.

Anciens thèmes de test **retirés** : `classique` / `moderne` / `minimal` (fichiers seed + tokens).

---



## Synthèse


| Indicateur                                | Valeur                                                      |
| ----------------------------------------- | ----------------------------------------------------------- |
| Templates **actifs** dans `seedTemplates` | **61**                                                      |
| Premium (`isPremium`) au seed             | **11** (Valencia, Seville, Rome, Athens, Venice, Lima, Quito, Accra, Bogota, Santiago, Nairobi via `PREMIUM_SEED_TEMPLATE_NAMES`) ; prix + `stripePriceId` à poser en admin |
| Hors seed                                 | —                                                           |


Dernière revue : **2026-10-24** (+ **Nairobi**, 11e premium : `HeaderTopTwo` (carte arrondie + photo qui chevauche), sidebar gauche sur panneau gris flottant `rounded-panel` ; + **Santiago**, 10e premium : `HeaderSplitNine`, bandeau de couleur qui traverse la page, sidebar sombre à droite ; modèle 7). Précédente : 2026-10-23 (+ **Bogota**, 9e premium : `HeaderSplitEight`, photo à cheval sur la jonction des colonnes ; modèle 3). Précédente : 2026-10-23 (+ **Accra**, 8e premium : `HeaderSplitSeven`, panneau de sidebar en arche (`svgShape` `arch-panel`), police display Poiret One imposée par le template ; modèle 2). Précédente : 2026-10-23 (+ **Quito**, 7e premium : `HeaderSplitSix` (nom sur deux lignes, trait de la couleur du CV derrière le nom, photo à droite), titres de section aérés `letterSpacing: "wide"` ; modèle 6). Précédente : 2026-10-23 (+ **Lima**, 6e premium : `HeaderTopOne` photo à droite, fond en vagues `svgShape` ; modèle 12). Précédente : 2026-10-23 (+ **Venice**, 5e premium : `HeaderTopOne` (description saisie dans le header, rangée de contacts pleine largeur), sidebar à droite ; modèle 11). Précédente : 2026-10-22 (+ **Athens**, 4e premium : `HeaderSplitOne`, photo en losange bordée, décor `footerBand`). Précédente : 2026-10-21 (+ **Rome**, 3e premium : `HeaderSplitFour`, premier template à utiliser les décors `layout.decor` — voir [`cv-layout-config.md`](./cv-layout-config.md) §4c). Précédente : 2026-10-13 (+ **2 premium** : Valencia = `HeaderSplitThree`, Seville = `HeaderSidebarThree` + décor de fin de sidebar `sidebarFooter`). Précédente : 2026-10-07 (`HeaderSidebarTwo`).

**Premium au seed** : `PREMIUM_SEED_TEMPLATE_NAMES` (`cv-template/index.ts`) → `prisma/seed.ts` pose `isPremium: true` (`capabilities` = `null` : toutes les options premium). **Pas de prix ni de `stripePriceId` au seed** : à poser en admin pour qu’ils soient vendables. Le seed est un upsert : ces champs commerciaux (et `capabilities`) survivent à un re-seed.

---



## Par `pageLayout`


| pageLayout             | Nb  | Templates                                                                                                                                                         |
| ---------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `OneColumnModel`       | 16  | Austin, Denver, Eindhoven, Geneva, Helsinki, Kyoto, Nara, Oslo, Oxford, Portland, Reykjavik, Seoul, Shenzhen, Stockholm, Tallinn, Zurich                          |
| `TwoColumnSideBar`     | 28  | Accra, Amsterdam, Athens, Berlin, Bogota, Brussels, Chicago, Copenhagen, Dublin, Florence, Frankfurt, Glasgow, Hamburg, Krakow, Lima, Lisbon, Nairobi, Quito, Rome, Rotterdam, Santiago, Seattle, Seville, Singapore, Tokyo, Toronto, Valencia, Venice |
| `TwoColumnCenter`      | 17  | Antwerp, Barcelona, Bilbao, Bordeaux, Bruges, Budapest, Cologne, Genoa, Ghent, Lyon, Madrid, Milan, Munich, Naples, Porto, Prague, Vienna                         |
| `OneColumnWithLeftBar` | 0   | —                                                                                                                                                                 |


---



## Par `sectionHeader`


| sectionHeader      | Nb  | Templates                                                                               |
| ------------------ | --- | --------------------------------------------------------------------------------------- |
| `HeaderOne`        | 6   | Florence, Geneva, Helsinki, Kyoto, Stockholm, Vienna                                    |
| `HeaderTwo`        | 5   | Krakow, Nara, Oslo, Prague, Reykjavik                                                   |
| `HeaderThree`      | 5   | Budapest, Denver, Lisbon, Seoul, Shenzhen                                               |
| `HeaderFour`       | 10  | Austin, Barcelona, Chicago, Eindhoven, Madrid, Oxford, Portland, Tallinn, Tokyo, Zurich |
| `HeaderSidebarOne` | 6   | Frankfurt, Genoa, Milan, Naples, Singapore, Toronto                                     |
| `HeaderSidebarTwo` | 6   | Bilbao, Bruges, Brussels, Copenhagen, Glasgow, Porto                                    |
| `HeaderSplitOne`   | 7   | Athens (premium), Berlin, Bordeaux, Hamburg, Lyon, Munich, Seattle                                                    |
| `HeaderSplitTwo`   | 6   | Amsterdam, Antwerp, Cologne, Dublin, Ghent, Rotterdam                                              |
| `HeaderSidebarThree` | 1   | Seville (premium)                                                                      |
| `HeaderSplitThree` | 1   | Valencia (premium)                                                                     |
| `HeaderSplitFour`  | 1   | Rome (premium)                                                                         |
| `HeaderSplitSix`   | 1   | Quito (premium)                                                                        |
| `HeaderSplitSeven` | 1   | Accra (premium)                                                                        |
| `HeaderSplitEight` | 1   | Bogota (premium)                                                                       |
| `HeaderSplitNine`  | 1   | Santiago (premium)                                                                     |
| `HeaderTopTwo`     | 1   | Nairobi (premium)                                                                      |
| `HeaderTopOne`    | 2   | Lima (premium), Venice (premium)                                                                     |


---



## Par `headerPlacement`

Défaut seed (`sharedLayout`) : `top`. Effet réel surtout en layouts 2 colonnes (voir `[cv-layout-config.md](./cv-layout-config.md)`).


| headerPlacement | Nb  | Templates                                                                                                                                                                                                                            |
| --------------- | --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `top`           | 29  | Austin, Barcelona, Budapest, Chicago*, Denver, Eindhoven, Florence*, Geneva, Helsinki, Krakow*, Kyoto, Lima, Lisbon*, Madrid, Nairobi, Nara, Oslo, Oxford, Portland, Prague, Reykjavik, Seoul, Shenzhen, Stockholm, Tallinn, Tokyo*, Venice, Vienna, Zurich |
| `sidebar`       | 13  | Bilbao, Bruges, Brussels, Copenhagen, Frankfurt, Genoa, Glasgow, Milan, Naples, Porto, Seville, Singapore, Toronto                                                                                                                            |
| `split`         | 15  | Amsterdam, Antwerp, Athens, Berlin, Bogota, Bordeaux, Cologne, Dublin, Ghent, Hamburg, Lyon, Munich, Quito, Rome, Rotterdam, Santiago, Seattle, Valencia                                                                                                                                    |


 Chicago, Florence, Krakow, Lisbon, Tokyo : `TwoColumnSideBar` + `headerPlacement: "top"` hérité (pas de `sidebar` / `split` explicite).

---



## Tableau détaillé (ordre `seedTemplates`)


| #   | Nom        | pageLayout       | sectionHeader    | headerPlacement | Couleur     | Premium                      |
| --- | ---------- | ---------------- | ---------------- | --------------- | ----------- | ---------------------------- |
| 1   | Stockholm  | OneColumnModel   | HeaderOne        | top             | yellow-600  | non                          |
| 2   | Kyoto      | OneColumnModel   | HeaderOne        | top             | red-600     | non                          |
| 3   | Oslo       | OneColumnModel   | HeaderTwo        | top             | teal-600    | non                          |
| 4   | Denver     | OneColumnModel   | HeaderThree      | top             | violet-400  | non                          |
| 5   | Seattle    | TwoColumnSideBar | HeaderSplitOne   | split           | slate-600   | non                          |
| 6   | Seoul      | OneColumnModel   | HeaderThree      | top             | sky-500     | non                          |
| 7   | Geneva     | OneColumnModel   | HeaderOne        | top             | gray-500    | non                          |
| 8   | Austin     | OneColumnModel   | HeaderFour       | top             | lime-500    | non                          |
| 9   | Portland   | OneColumnModel   | HeaderFour       | top             | sky-500     | non                          |
| 10  | Tallinn    | OneColumnModel   | HeaderFour       | top             | violet-500  | non                          |
| 11  | Zurich     | OneColumnModel   | HeaderFour       | top             | red-600     | non                          |
| 12  | Chicago    | TwoColumnSideBar | HeaderFour       | top*            | orange-400  | non                          |
| 13  | Tokyo      | TwoColumnSideBar | HeaderFour       | top*            | yellow-600  | non                          |
| 14  | Lisbon     | TwoColumnSideBar | HeaderThree      | top*            | violet-400  | non                          |
| 15  | Florence   | TwoColumnSideBar | HeaderOne        | top*            | sky-500     | non                          |
| 16  | Helsinki   | OneColumnModel   | HeaderOne        | top             | emerald-600 | non                          |
| 17  | Nara       | OneColumnModel   | HeaderTwo        | top             | mauve-600   | non                          |
| 18  | Reykjavik  | OneColumnModel   | HeaderTwo        | top             | cyan-500    | non                          |
| 19  | Krakow     | TwoColumnSideBar | HeaderTwo        | top*            | amber-600   | non                          |
| 20  | Shenzhen   | OneColumnModel   | HeaderThree      | top             | indigo-500  | non                          |
| 21  | Eindhoven  | OneColumnModel   | HeaderFour       | top             | gray-500    | non                          |
| 22  | Oxford     | OneColumnModel   | HeaderFour       | top             | mauve-600   | non                          |
| 23  | Singapore  | TwoColumnSideBar | HeaderSidebarOne | sidebar         | lime-500    | non                          |
| 24  | Toronto    | TwoColumnSideBar | HeaderSidebarOne | sidebar         | blue-600    | non                          |
| 25  | Frankfurt  | TwoColumnSideBar | HeaderSidebarOne | sidebar         | olive-700   | non                          |
| 26  | Berlin     | TwoColumnSideBar | HeaderSplitOne   | split           | teal-600    | non                          |
| 27  | Hamburg    | TwoColumnSideBar | HeaderSplitOne   | split           | rose-600    | non                          |
| 28  | Vienna     | TwoColumnCenter  | HeaderOne        | top             | indigo-700  | non                          |
| 29  | Prague     | TwoColumnCenter  | HeaderTwo        | top             | blue-600    | non                          |
| 30  | Budapest   | TwoColumnCenter  | HeaderThree      | top             | fuchsia-500 | non                          |
| 31  | Madrid     | TwoColumnCenter  | HeaderFour       | top             | green-600   | non (bandeau gris)           |
| 32  | Barcelona  | TwoColumnCenter  | HeaderFour       | top             | purple-500  | non (bandeau primary)        |
| 33  | Munich     | TwoColumnCenter  | HeaderSplitOne   | split           | pink-400    | non (sidebar light)          |
| 34  | Milan      | TwoColumnCenter  | HeaderSidebarOne | sidebar         | stone-600   | non (sidebar light)          |
| 35  | Genoa      | TwoColumnCenter  | HeaderSidebarOne | sidebar         | zinc-600    | non (sans bg)                |
| 36  | Naples     | TwoColumnCenter  | HeaderSidebarOne | sidebar         | mist-600    | non (sidebar sombre Hamburg) |
| 37  | Lyon       | TwoColumnCenter  | HeaderSplitOne   | split           | neutral-600 | non (sans bg)                |
| 38  | Bordeaux   | TwoColumnCenter  | HeaderSplitOne   | split           | red-700     | non (sidebar sombre Hamburg) |
| 39  | Amsterdam  | TwoColumnSideBar | HeaderSplitTwo   | split           | cyan-700    | non (sidebar light)          |
| 40  | Rotterdam  | TwoColumnSideBar | HeaderSplitTwo   | split           | emerald-700 | non (sidebar sombre Hamburg) |
| 41  | Dublin     | TwoColumnSideBar | HeaderSplitTwo   | split           | violet-600  | non (sidebar blanche)        |
| 42  | Antwerp    | TwoColumnCenter  | HeaderSplitTwo   | split           | amber-700   | non (sidebar light)          |
| 43  | Cologne    | TwoColumnCenter  | HeaderSplitTwo   | split           | slate-700   | non (sidebar sombre Hamburg) |
| 44  | Ghent      | TwoColumnCenter  | HeaderSplitTwo   | split           | lime-600    | non (sidebar blanche)        |
| 45  | Brussels   | TwoColumnSideBar | HeaderSidebarTwo | sidebar         | taupe-600   | non (sidebar light)          |
| 46  | Copenhagen | TwoColumnSideBar | HeaderSidebarTwo | sidebar         | sky-700     | non (sidebar blanche)        |
| 47  | Glasgow    | TwoColumnSideBar | HeaderSidebarTwo | sidebar         | teal-700    | non (sidebar sombre Hamburg) |
| 48  | Bruges     | TwoColumnCenter  | HeaderSidebarTwo | sidebar         | orange-600  | non (sidebar light)          |
| 49  | Porto      | TwoColumnCenter  | HeaderSidebarTwo | sidebar         | purple-700  | non (sidebar blanche)        |
| 50  | Bilbao     | TwoColumnCenter  | HeaderSidebarTwo | sidebar         | green-700   | non (sidebar sombre Hamburg) |
| 51  | Valencia   | TwoColumnSideBar | HeaderSplitThree   | split           | green-600   | **oui** (photo + contacts sidebar, grand nom + pastille) |
| 52  | Seville    | TwoColumnSideBar | HeaderSidebarThree | sidebar         | teal-600    | **oui** (bandeau couleur, photo à cheval, sidebar claire) |
| 53  | Rome       | TwoColumnSideBar | HeaderSplitFour    | split           | amber-500   | **oui** (sidebar sombre, photo en bulle (coin bas-gauche cassé) à bordure blanche sur un triangle d'accent, bandeau gris pour le nom, trait de colonne ; décors `layout.decor`) |
| 54  | Athens     | TwoColumnSideBar | HeaderSplitOne     | split           | yellow-600  | **oui** (photo en losange bordée d'or `stylePhoto: "diamond"` + `photoBorder`, trait d'or `columnRule`, bandeau de pied `footerBand`) |
| 55  | Venice     | TwoColumnSideBar | HeaderTopOne       | top             | orange-600  | **oui** (header pleine largeur : description saisie dans le header `descriptionInHeader`, rangée de contacts adresse / e-mail / téléphone / âge / permis ; sidebar à droite, grande colonne sans couleur) |
| 56  | Lima       | TwoColumnSideBar | HeaderTopOne       | top             | blue-800    | **oui** (photo à droite, colonne étroite à droite, contacts sur deux lignes (`contactsStyle: "labeled"`, comme Lima), fond de page en vagues claires : la forme SVG `svgShape` `wave-duo` dans deux coins opposés (haut-droit, bas-gauche), couleurs dérivées de celle du CV ; forme provisoire) |
| 57  | Quito      | TwoColumnSideBar | HeaderSplitSix    | split           | blue-900    | **oui** (sidebar bleu clair avec les coordonnées, prénom léger + nom gras traversé à moitié par un trait de la couleur du CV (nuance de la sidebar, 17 px), intitulé espacé, photo à droite ; titres de section serif aérés ; sans décor) |
| 58  | Accra      | TwoColumnSideBar | HeaderSplitSeven  | split           | taupe-600   | **oui** (panneau de sidebar beige à coin arrondi en arche `svgShape` `arch-panel`, photo ronde + contacts empilés centrés, nom en Poiret One avec étoiles, fin trait vertical, compétences en pastilles ; formes SVG provisoires) |
| 59  | Bogota     | TwoColumnSideBar | HeaderSplitEight  | split           | black       | **oui** (sidebar gris clair avec coordonnées sans icône, photo carrée arrondie à bordure blanche **à cheval sur la jonction** des colonnes, nom en trait léger sur deux lignes, intitulé en capitales ; sans décor) |
| 60  | Santiago   | TwoColumnSideBar | HeaderSplitNine   | split           | orange-500  | **oui** (sidebar sombre à droite, bandeau orange qui traverse la page avec nom et intitulé blancs, photo ronde à anneau sombre qui chevauche le bandeau, titres de section en bandeaux, bandeau de pied sur toute la largeur de la page) |
| 61  | Nairobi    | TwoColumnSideBar | HeaderTopTwo      | top             | orange-500  | **oui** (carte arrondie en nuance -300 qui passe sous la photo (contour blanc), texte noir, 5 coordonnées sans icône ; sidebar gauche sur panneau gris flottant `rounded-panel`, compétences en barres ; « Profil » en grande colonne) |


---



## Comment mettre à jour

1. Ajouter le fichier seed (`one-column/` ou `two-columns/`) via `defineTemplate` (poser `sectionHeader` + `pageLayout` / `headerPlacement`).
2. Ajouter `xxxTokens` dans `themeTokens.ts` :
  `defineTokens(mergeTokenOverrides(headerXTokenDefaults, { …deltas }))`  
   — le preset `headerX` = le même `sectionHeader` que le seed.
3. L’exporter dans `prisma/seedDatas/cv-template/index.ts` (`seedTemplates`).
4. Recalculer les tableaux **Par pageLayout / sectionHeader / headerPlacement** + ligne détaillée + ligne preset typo.
5. Mettre à jour la date « Dernière revue » et le compteur synthèse.
6. Re-seed : `npm run seed:templates` (upsert des templates seuls, prix / Price Stripe conservés) ou `npm run seed` (reset utilisateurs / couleurs / billing + même upsert). Un CV déjà créé garde le layout copié à sa création : en créer un nouveau pour voir un template modifié.
7. Template à décors : renseigner `layout.decor` (voir [`cv-layout-config.md`](./cv-layout-config.md) §4c) ; l'ajouter aussi à `PREMIUM_SEED_TEMPLATE_NAMES` s'il est premium, et au mapping `templateStyleCategories.ts` (sinon le seed throw). Mettre à jour les tests de comptage (`templateStyleCategories.test.ts`).

Pas besoin d’admin builder tant que le catalogue évolue surtout en seed pré-prod.