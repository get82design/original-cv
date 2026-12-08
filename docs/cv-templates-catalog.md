# Catalogue templates (inventaire seed)

Les templates se créent et s'itèrent par **seeds** (`defineTemplate` + re-seed), pas via un builder admin. L'admin `/admin/templates` ne gère que les flags catalogue (`isActive`, `isPremium`, prix, `stripePriceId`, featured, sort, unlock gifts, `capabilities`), jamais la structure, le layout ni les modules.

Sources code :

- structure et layout : `prisma/seedDatas/cv-template/` (`seedTemplates` dans `index.ts`)
- typo : `prisma/seedDatas/themeTokens.ts` + presets `headerTokenDefaults.ts`
- config layout et headers : [`cv-layout-config.md`](./cv-layout-config.md)
- règle agent : `.claude/rules/templates-seed.md`

L'inventaire (synthèse, répartitions, tableau détaillé) est **généré** : voir le bloc plus bas. Seule la colonne « Notes » se rédige à la main.

## `variant` (sections)

`defineTemplate({ variant })` → `buildComponents` : `1` = `Section*One`, `2` = `Section*Two`.

- `variant: 2` : réservé aux CV `OneColumnModel`
- **2 colonnes** (`TwoColumnSideBar` / `TwoColumnCenter`) : toujours `variant: 1`

## Typo seed (`themeTokens` + presets header)

| Fichier | Rôle |
| --- | --- |
| `themeTokens.ts` → `defaultTokens` | Base typo |
| `themeTokens.ts` → `defineTokens(overrides)` | Deep-merge partiel sur `defaultTokens` |
| `headerTokenDefaults.ts` | Preset **header only**, un par `sectionHeader` : `header<X>TokenDefaults` (ex. `HeaderSplitOne` → `headerSplitOneTokenDefaults`) |
| `mergeTokenOverrides(...)` | Empile preset + deltas sans écraser un rôle entier |

**Convention** : le thème d'un template part du preset qui correspond à son `sectionHeader`, puis n'écrit que les deltas (sections, corps, variantes).

```ts
// Ex. Kyoto (HeaderOne)
export const kyotoTokens = defineTokens(
  mergeTokenOverrides(headerOneTokenDefaults, {
    sectionTitle: { colorSelect: "black" },
  }),
);
```

⚠️ Ne pas faire `{ ...preset, headerTitle: { textAlign: "center" } }` : cela **remplace** tout le bloc. Utiliser `mergeTokenOverrides`.

Cas particulier : Oslo part du preset `HeaderTwo` avec des overrides historiques (`weightSelect: "md"` pour le titre, sous-titre plus gros).

## Inventaire

<!-- BEGIN GENERATED: template-catalog -->

> Bloc généré par `npm run catalog:templates` à partir de `seedTemplates` : ne pas le modifier à la main. Seule la colonne **Notes** du tableau détaillé est conservée d'une génération à l'autre. Un test (`templateCatalogDoc.test.ts`) échoue si ce bloc n'est pas à jour.

## Synthèse

| Indicateur | Valeur |
| --- | --- |
| Templates dans `seedTemplates` | **61** |
| Premium au seed (`PREMIUM_SEED_TEMPLATE_NAMES`) | **11** : Valencia, Seville, Rome, Athens, Venice, Lima, Quito, Accra, Bogota, Santiago, Nairobi |

Le seed ne pose ni prix ni `stripePriceId` : à saisir en admin pour qu'un premium soit vendable.

## Par `pageLayout`

| pageLayout | Nb | Templates |
| --- | --- | --- |
| `OneColumnModel` | 16 | Austin, Denver, Eindhoven, Geneva, Helsinki, Kyoto, Nara, Oslo, Oxford, Portland, Reykjavik, Seoul, Shenzhen, Stockholm, Tallinn, Zurich |
| `TwoColumnSideBar` | 28 | Accra (premium), Amsterdam, Athens (premium), Berlin, Bogota (premium), Brussels, Chicago, Copenhagen, Dublin, Florence, Frankfurt, Glasgow, Hamburg, Krakow, Lima (premium), Lisbon, Nairobi (premium), Quito (premium), Rome (premium), Rotterdam, Santiago (premium), Seattle, Seville (premium), Singapore, Tokyo, Toronto, Valencia (premium), Venice (premium) |
| `TwoColumnCenter` | 17 | Antwerp, Barcelona, Bilbao, Bordeaux, Bruges, Budapest, Cologne, Genoa, Ghent, Lyon, Madrid, Milan, Munich, Naples, Porto, Prague, Vienna |
| `OneColumnWithLeftBar` | 0 | — |

## Par `sectionHeader`

| sectionHeader | Nb | Templates |
| --- | --- | --- |
| `HeaderOne` | 6 | Florence, Geneva, Helsinki, Kyoto, Stockholm, Vienna |
| `HeaderTwo` | 5 | Krakow, Nara, Oslo, Prague, Reykjavik |
| `HeaderThree` | 5 | Budapest, Denver, Lisbon, Seoul, Shenzhen |
| `HeaderSplitOne` | 7 | Athens (premium), Berlin, Bordeaux, Hamburg, Lyon, Munich, Seattle |
| `HeaderFour` | 10 | Austin, Barcelona, Chicago, Eindhoven, Madrid, Oxford, Portland, Tallinn, Tokyo, Zurich |
| `HeaderSidebarOne` | 6 | Frankfurt, Genoa, Milan, Naples, Singapore, Toronto |
| `HeaderSplitTwo` | 6 | Amsterdam, Antwerp, Cologne, Dublin, Ghent, Rotterdam |
| `HeaderSidebarTwo` | 6 | Bilbao, Bruges, Brussels, Copenhagen, Glasgow, Porto |
| `HeaderSplitThree` | 1 | Valencia (premium) |
| `HeaderSidebarThree` | 1 | Seville (premium) |
| `HeaderSplitFour` | 1 | Rome (premium) |
| `HeaderTopOne` | 2 | Lima (premium), Venice (premium) |
| `HeaderSplitSix` | 1 | Quito (premium) |
| `HeaderSplitSeven` | 1 | Accra (premium) |
| `HeaderSplitEight` | 1 | Bogota (premium) |
| `HeaderSplitNine` | 1 | Santiago (premium) |
| `HeaderTopTwo` | 1 | Nairobi (premium) |

## Par `headerPlacement`

Valeur par défaut du seed (`sharedLayout`) : `top`. L'effet réel ne concerne que les layouts 2 colonnes (voir [`cv-layout-config.md`](./cv-layout-config.md)).

| headerPlacement | Nb | Templates |
| --- | --- | --- |
| `top` | 29 | Austin, Barcelona, Budapest, Chicago, Denver, Eindhoven, Florence, Geneva, Helsinki, Krakow, Kyoto, Lima (premium), Lisbon, Madrid, Nairobi (premium), Nara, Oslo, Oxford, Portland, Prague, Reykjavik, Seoul, Shenzhen, Stockholm, Tallinn, Tokyo, Venice (premium), Vienna, Zurich |
| `sidebar` | 13 | Bilbao, Bruges, Brussels, Copenhagen, Frankfurt, Genoa, Glasgow, Milan, Naples, Porto, Seville (premium), Singapore, Toronto |
| `split` | 19 | Accra (premium), Amsterdam, Antwerp, Athens (premium), Berlin, Bogota (premium), Bordeaux, Cologne, Dublin, Ghent, Hamburg, Lyon, Munich, Quito (premium), Rome (premium), Rotterdam, Santiago (premium), Seattle, Valencia (premium) |

## Tableau détaillé (ordre `seedTemplates`)

| # | Nom | pageLayout | sectionHeader | headerPlacement | Couleur | Premium | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Stockholm | OneColumnModel | HeaderOne | top | yellow-600 | non |  |
| 2 | Kyoto | OneColumnModel | HeaderOne | top | red-600 | non |  |
| 3 | Oslo | OneColumnModel | HeaderTwo | top | teal-600 | non |  |
| 4 | Denver | OneColumnModel | HeaderThree | top | violet-400 | non |  |
| 5 | Seattle | TwoColumnSideBar | HeaderSplitOne | split | slate-600 | non |  |
| 6 | Seoul | OneColumnModel | HeaderThree | top | sky-500 | non |  |
| 7 | Geneva | OneColumnModel | HeaderOne | top | gray-500 | non |  |
| 8 | Austin | OneColumnModel | HeaderFour | top | lime-500 | non |  |
| 9 | Portland | OneColumnModel | HeaderFour | top | sky-500 | non |  |
| 10 | Tallinn | OneColumnModel | HeaderFour | top | violet-500 | non |  |
| 11 | Zurich | OneColumnModel | HeaderFour | top | red-600 | non |  |
| 12 | Chicago | TwoColumnSideBar | HeaderFour | top | orange-400 | non |  |
| 13 | Tokyo | TwoColumnSideBar | HeaderFour | top | yellow-600 | non |  |
| 14 | Lisbon | TwoColumnSideBar | HeaderThree | top | violet-400 | non |  |
| 15 | Florence | TwoColumnSideBar | HeaderOne | top | sky-500 | non |  |
| 16 | Helsinki | OneColumnModel | HeaderOne | top | emerald-600 | non |  |
| 17 | Nara | OneColumnModel | HeaderTwo | top | mauve-600 | non |  |
| 18 | Reykjavik | OneColumnModel | HeaderTwo | top | cyan-500 | non |  |
| 19 | Krakow | TwoColumnSideBar | HeaderTwo | top | amber-600 | non |  |
| 20 | Shenzhen | OneColumnModel | HeaderThree | top | indigo-500 | non |  |
| 21 | Eindhoven | OneColumnModel | HeaderFour | top | gray-500 | non |  |
| 22 | Oxford | OneColumnModel | HeaderFour | top | mauve-600 | non |  |
| 23 | Singapore | TwoColumnSideBar | HeaderSidebarOne | sidebar | lime-500 | non |  |
| 24 | Toronto | TwoColumnSideBar | HeaderSidebarOne | sidebar | blue-600 | non |  |
| 25 | Frankfurt | TwoColumnSideBar | HeaderSidebarOne | sidebar | olive-700 | non |  |
| 26 | Berlin | TwoColumnSideBar | HeaderSplitOne | split | teal-600 | non |  |
| 27 | Hamburg | TwoColumnSideBar | HeaderSplitOne | split | rose-600 | non |  |
| 28 | Vienna | TwoColumnCenter | HeaderOne | top | indigo-700 | non |  |
| 29 | Prague | TwoColumnCenter | HeaderTwo | top | blue-600 | non |  |
| 30 | Budapest | TwoColumnCenter | HeaderThree | top | fuchsia-500 | non |  |
| 31 | Madrid | TwoColumnCenter | HeaderFour | top | green-600 | non | bandeau gris |
| 32 | Barcelona | TwoColumnCenter | HeaderFour | top | purple-500 | non | bandeau primary |
| 33 | Munich | TwoColumnCenter | HeaderSplitOne | split | pink-400 | non | sidebar light |
| 34 | Milan | TwoColumnCenter | HeaderSidebarOne | sidebar | stone-600 | non | sidebar light |
| 35 | Genoa | TwoColumnCenter | HeaderSidebarOne | sidebar | zinc-600 | non | sans bg |
| 36 | Naples | TwoColumnCenter | HeaderSidebarOne | sidebar | mist-600 | non | sidebar sombre Hamburg |
| 37 | Lyon | TwoColumnCenter | HeaderSplitOne | split | neutral-600 | non | sans bg |
| 38 | Bordeaux | TwoColumnCenter | HeaderSplitOne | split | red-700 | non | sidebar sombre Hamburg |
| 39 | Amsterdam | TwoColumnSideBar | HeaderSplitTwo | split | cyan-700 | non | sidebar light |
| 40 | Rotterdam | TwoColumnSideBar | HeaderSplitTwo | split | emerald-700 | non | sidebar sombre Hamburg |
| 41 | Dublin | TwoColumnSideBar | HeaderSplitTwo | split | violet-600 | non | sidebar blanche |
| 42 | Antwerp | TwoColumnCenter | HeaderSplitTwo | split | amber-700 | non | sidebar light |
| 43 | Cologne | TwoColumnCenter | HeaderSplitTwo | split | slate-700 | non | sidebar sombre Hamburg |
| 44 | Ghent | TwoColumnCenter | HeaderSplitTwo | split | lime-600 | non | sidebar blanche |
| 45 | Brussels | TwoColumnSideBar | HeaderSidebarTwo | sidebar | taupe-600 | non | sidebar light |
| 46 | Copenhagen | TwoColumnSideBar | HeaderSidebarTwo | sidebar | sky-700 | non | sidebar blanche |
| 47 | Glasgow | TwoColumnSideBar | HeaderSidebarTwo | sidebar | teal-700 | non | sidebar sombre Hamburg |
| 48 | Bruges | TwoColumnCenter | HeaderSidebarTwo | sidebar | orange-600 | non | sidebar light |
| 49 | Porto | TwoColumnCenter | HeaderSidebarTwo | sidebar | purple-700 | non | sidebar blanche |
| 50 | Bilbao | TwoColumnCenter | HeaderSidebarTwo | sidebar | green-700 | non | sidebar sombre Hamburg |
| 51 | Valencia | TwoColumnSideBar | HeaderSplitThree | split | green-600 | **oui** | photo + contacts sidebar, grand nom + pastille |
| 52 | Seville | TwoColumnSideBar | HeaderSidebarThree | sidebar | teal-600 | **oui** | bandeau couleur, photo à cheval, sidebar claire |
| 53 | Rome | TwoColumnSideBar | HeaderSplitFour | split | amber-500 | **oui** | sidebar sombre, photo en bulle (coin bas-gauche cassé) à bordure blanche sur un triangle d'accent, bandeau gris pour le nom, trait de colonne ; décors `layout.decor` |
| 54 | Athens | TwoColumnSideBar | HeaderSplitOne | split | yellow-600 | **oui** | photo en losange bordée d'or `stylePhoto: "diamond"` + `photoBorder`, trait d'or `columnRule`, bandeau de pied `footerBand` |
| 55 | Venice | TwoColumnSideBar | HeaderTopOne | top | orange-600 | **oui** | header pleine largeur : description saisie dans le header `descriptionInHeader`, rangée de contacts adresse / e-mail / téléphone / âge / permis ; sidebar à droite, grande colonne sans couleur |
| 56 | Lima | TwoColumnSideBar | HeaderTopOne | top | blue-800 | **oui** | photo à droite, colonne étroite à droite, contacts sur deux lignes (`contactsStyle: "labeled"`, comme Lima), fond de page en vagues claires : la forme SVG `svgShape` `wave-duo` dans deux coins opposés (haut-droit, bas-gauche), couleurs dérivées de celle du CV ; forme provisoire |
| 57 | Quito | TwoColumnSideBar | HeaderSplitSix | split | blue-900 | **oui** | sidebar bleu clair avec les coordonnées, prénom léger + nom gras traversé à moitié par un trait de la couleur du CV (nuance de la sidebar, 17 px), intitulé espacé, photo à droite ; titres de section serif aérés ; sans décor |
| 58 | Accra | TwoColumnSideBar | HeaderSplitSeven | split | taupe-600 | **oui** | panneau de sidebar beige à coin arrondi en arche `svgShape` `arch-panel`, photo ronde + contacts empilés centrés, nom en Poiret One avec étoiles, fin trait vertical, compétences en pastilles ; formes SVG provisoires |
| 59 | Bogota | TwoColumnSideBar | HeaderSplitEight | split | black | **oui** | sidebar gris clair avec coordonnées sans icône, photo carrée arrondie à bordure blanche **à cheval sur la jonction** des colonnes, nom en trait léger sur deux lignes, intitulé en capitales ; sans décor |
| 60 | Santiago | TwoColumnSideBar | HeaderSplitNine | split | orange-500 | **oui** | sidebar sombre à droite, bandeau orange qui traverse la page avec nom et intitulé blancs, photo ronde à anneau sombre qui chevauche le bandeau, titres de section en bandeaux, bandeau de pied sur toute la largeur de la page |
| 61 | Nairobi | TwoColumnSideBar | HeaderTopTwo | top | orange-500 | **oui** | carte arrondie en nuance -300 qui passe sous la photo (contour blanc), texte noir, 5 coordonnées sans icône ; sidebar gauche sur panneau gris flottant `rounded-panel`, compétences en barres ; « Profil » en grande colonne |

<!-- END GENERATED: template-catalog -->

## Comment mettre à jour

1. Ajouter le fichier seed (`one-column/` ou `two-columns/`) via `defineTemplate` (poser `sectionHeader` + `pageLayout` / `headerPlacement`).
2. Ajouter `xxxTokens` dans `themeTokens.ts` : `defineTokens(mergeTokenOverrides(headerXTokenDefaults, { …deltas }))`, avec le preset du même `sectionHeader` que le seed.
3. L'exporter dans `prisma/seedDatas/cv-template/index.ts` (`seedTemplates`) ; l'ajouter aussi à `PREMIUM_SEED_TEMPLATE_NAMES` s'il est premium.
4. Ajouter son nom au mapping `templateStyleCategories.ts` (sinon le seed lève une erreur) et mettre à jour le test de comptage `templateStyleCategories.test.ts`.
5. Template à décors : renseigner `layout.decor` (voir [`cv-layout-config.md`](./cv-layout-config.md) §4c).
6. Régénérer l'inventaire : `npm run catalog:templates`, puis rédiger la colonne « Notes » du nouveau template. Le test `templateCatalogDoc.test.ts` échoue tant que le bloc généré n'est pas à jour.
7. Re-seed : `npm run seed:templates` (upsert des templates seuls, prix et Price Stripe conservés) ou `npm run seed` (reset utilisateurs / couleurs / billing + même upsert). Un CV déjà créé garde le layout copié à sa création : en créer un nouveau pour voir un template modifié.
