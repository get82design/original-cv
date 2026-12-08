---
paths:
  - "src/features/cv-editor/**"
  - "__tests__/features/cv-editor/**"
---

# Éditeur CV

Détail : `docs/cv-editor.md` · layouts et headers : `docs/cv-layout-config.md` · dualité Profile / CV : `docs/data-model.md`.

## Structure

- Shell : `CvEditor.tsx` (dock, dialogs, layouts). Formulaire et save : `component/form/FormCv`, `mapCvToSaveInput`, `CvFormSaveContext`.
- DnD : `component/kit-dnd/` (`one-column-model`, `two-columns-model`, `shared/`, `register/PageLayoutRegister`).
- Sections : `component/template/components/*` + `register/*` + `init*.ts`. Mise en page : `component/custom-cv-input/`.

## Page A4

- `utils/cvPage.ts` porte les constantes (940×1300) et la pagination (`packSectionsIntoPages`, `mergeTwoColumnPages`).
- Toute modification des constantes ou de la pagination exige la mise à jour de `__tests__/features/cv-editor/cvPage.test.ts`.
- Un header qui change la hauteur utile se déclare dans `utils/cvHeaderPlacement.ts` (ids de mesure et hauteurs réservées), sinon la pagination se trompe.

## Règles

- Nouvelle section : imiter un domaine voisin (`init*` + `register` + `Section*` + `fieldName*`), ne pas inventer un autre pattern.
- Préserver dnd-kit et l'ordre `CVModule` / `CVModuleItem` (`@/utils/moduleOrder`). Ne pas réécrire le flow DnD ni la pagination.
- `headerPlacement` est figé par le template (seed), il n'y a pas d'input utilisateur.
- Profile = vivier, CV = instance. Pas de synchronisation silencieuse : uniquement via un flux explicite (import, « données du profil »).
- Gating premium et débits : le serveur décide (`templateAccessService`). L'UI (`isTemplateLocked`, cadenas) n'est qu'un confort.
- Les tests d'éditeur ciblent les utils purs et les mappers. Pas de test E2E fragile sur PrimeReact ou le DnD sans demande.
