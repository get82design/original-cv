# Style de code

Objectif : coller au style existant du repo, pas à un style générique. Quand un fichier voisin a une convention, la suivre.

## Préférences validées

| Sujet | Règle |
|-------|-------|
| Commentaires | En **français**, utiles (le pourquoi, une contrainte métier), jamais narratifs |
| Tests | **Obligatoires** pour tout changement de logique, service ou règle métier |
| Messages d’erreur | **Français** pour les services et l’UI ; codes techniques en EN (`FORBIDDEN`, `CV_ALREADY_EXISTS`…) |
| Nommage | Garder le franglais existant (`formation`, `competence`, `mise-en-page`…), ne pas angliciser en masse |
| Gros fichiers | Découper **seulement** si vraiment trop gros ou si les responsabilités se mélangent |
| UI | Version propre dès le premier jet ; refacto autour = au cas par cas |

Exemple de message : `"Ce CV ne vous appartient pas"`, `"Limite de CV atteinte"` — pas `"Not your CV"`.

## Biome

Config : `biome.json`. Tabs, guillemets doubles, points-virgules, virgules finales, `lineWidth: 100`, fins de ligne **CRLF**. `organizeImports` est actif : ne pas inventer d’ordre manuel.

- Un hook PostToolUse (`.claude/hooks/biome-format.mjs`) lance `biome check --write` sur chaque fichier TS/JS édité par l’agent. En édition manuelle : `npx biome check --write <fichier>`.
- Toujours en **nommant les fichiers**, jamais sur un dossier : le dépôt contient des imports non triés d’origine, ce qui produit des diffs hors scope. Vérifier `git status` après un `--write`.
- Le CSS n’est ni linté ni formaté : ne pas le reformater en masse.

## TypeScript

- `strict` + `noUncheckedIndexedAccess` + `exactOptionalPropertyTypes` : gérer `undefined` explicitement.
- Pas de nouveau `any` ; typage via schemas Zod, types Prisma ou `@utils/trpc.types`.
- `import type` pour les types (`verbatimModuleSyntax`). Aliases : `@/`, `@utils/`, `@server/`, `@generated/`.
- Props : `interface XxxProps` en haut du fichier (sauf type partagé).
- `as const` et unions littérales plutôt que des chaînes magiques dispersées.

## Exports et nommage

- Composants : `export const Foo = (…) => { … }` (`export function` accepté si le voisin l’utilise). Fonctionnels uniquement.
- Services : `export class FooService { … }` + `export const fooService = new FooService()`.
- Fichiers : PascalCase pour les composants (`GeneralPhoto.tsx`), camelCase pour utils et services (`cvPage.ts`, `cvSaveService.ts`).
- Factories d’init : `createInitFormation`, `createInit…`.

## React

- Forms : react-hook-form (`useFormContext`, `Controller`) + inputs partagés (`InputTextCv`, `*Rhf`).
- PrimeReact + Tailwind, pas de nouveau kit. Context local ou props, pas de store global.
- `useMemo` / `useCallback` seulement si déjà présents dans la zone ou si une perf est mesurée.

## Diffs et scope

- Changer ce qui est demandé, proprement. Nouvelle feature métier : schema Zod → service → router → UI → test.
- Pas de renommage massif « pour nettoyer », pas de refacto hors scope.
- Préférer étendre le fichier ou le service existant plutôt que créer cinq micro-fichiers.

## Anti-patterns

- Contourner ownership ou quotas côté client.
- Dupliquer une logique déjà dans un service ou un util (`cvPage`, `moduleOrder`, `fieldName*`).
- Abstraction prématurée (wrapper générique pour un seul usage).
- Réécrire un flow DnD ou la pagination A4 from scratch.
- Persister des data URLs alors que le stockage fichier / S3 existe.
- Livrer de la logique sans test.

## Checklist avant de proposer du code

1. Un fichier, service ou input fait-il déjà la même chose ?
2. La dualité Profile ↔ CV est-elle respectée ?
3. Auth, ownership et quotas sont-ils côté serveur ?
4. Types stricts, sans `!` abusifs ni `any` ?
5. Erreurs et commentaires en français ?
6. Test ajouté ou mis à jour ?
