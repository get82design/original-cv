---
name: Profils exemples V3 — diversifier les données démo
overview: Passer d'un seul profil démo (Clara Delorme, conseillère de vente) à 3-5 profils exemples variés, chacun avec un contenu cohérent (métier, sections remplies, ton), associés aux templates pour la galerie, les vignettes et le seed. Photos traitées en dernier.
todos:
  - id: p0-inventaire
    content: "Phase 0 — Cadrage : 3 personas retenus (Clara, Thomas, Sarah), source = profils_d_taill_s_cv.md ; reste à répartir les sections pour les différencier"
    status: in_progress
  - id: p1-structure
    content: "Phase 1 — Structure unique de profil démo (un seul fichier source par persona, utilisé par le seed ET la galerie) + tests — livrée : src/features/models-list/demoProfiles/ (types, buildDemoFormValues, claraDelorme pilote, registre) ; galerie branchée ; seed à brancher en phase 4"
    status: completed
  - id: p2-profils
    content: "Phase 2 — Intégrer Thomas Mercier et Sarah Benali, aligner Clara sur sa fiche ; sections volontairement différentes — livrée : 5 profils dans demoProfiles/ (+ icône TikTok et 26 icônes ajoutées aux registres)"
    status: completed
  - id: p3-association
    content: "Phase 3 — Association persona ↔ template : rotation par style + exceptions manuelles (templateAssociation.ts), galerie /modeles branchée ; fiches /modeles/[slug] et vignettes en phase 5"
    status: completed
  - id: p4-seed
    content: "Phase 4 — Seed : un CV par persona (idempotent), compte démo / admin — livrée : prisma/seedDatas/seed.demoCvs.ts (seed.cvs.ts supprimé), buildDemoCvInput, test base incluse"
    status: completed
  - id: p5-vignettes
    content: "Phase 5 — Vignettes PNG régénérées avec les bons personas — livrée : page pages/render/vignette/[template].tsx + npm run thumbnails (Chrome headless, 61 templates, 600 px de large)"
    status: completed
  - id: p6-photos
    content: "Phase 6 — Photos des personas + droits (on en rediscute à la fin) — cadre livré (registre photoSources.ts + test, CGU, privacy) ; reste à renseigner la provenance des 5 portraits"
    status: in_progress
---

# Profils exemples V3

## Constat

- Un seul profil démo : **Clara Delorme** (conseillère de vente), dupliqué à la main à 2 endroits :
  - `prisma/seedDatas/seed.cvs.ts` (`buildCvClaraDelorme`, avec IDs DB, tags, compétences) ;
  - `src/features/models-list/galleryDemoValues.ts` (copie adaptée form, sans IDs).
- Conséquence : tous les templates (catalogue, fiches, vignettes) racontent la même histoire ; sections « par défaut ».
- Risque si on ajoute des profils en copiant ce schéma : N × 2 fichiers à maintenir en parallèle.

## Objectifs

1. **3 profils** (5 max), très différents : métier, séniorité, sections remplies, ton.
2. Une **seule source de vérité** par persona (seed + galerie).
3. Chaque template est montré avec le persona qui lui va le mieux.

## Mise à jour : 5 profils, données riches

Décision : **5 profils** (Clara, Thomas, Sarah + Inès, Lucas). Chaque profil remplit **toutes** les sections ; c'est le template qui choisit ce qu'il active. Compétences / Skills / Tags partent d'une même liste maître par profil, rendue de 3 façons. Contenu complet : [`profils-exemples-contenu.md`](./profils-exemples-contenu.md) (à valider avant le code).

## Phase 0 — Inventaire et cadrage

Source : `profils_d_taill_s_cv.md` (3 fiches détaillées). Personas retenus :

| Persona | Métier | Particularité |
|---------|--------|---------------|
| Clara Delorme | Conseillère de vente senior (retail) | déjà en seed ; atouts, stats, bénévolat |
| Thomas Mercier | Développeur full-stack JS/TS | open source, certification AWS, stats techniques |
| Sarah Benali | Architecte DE-HMONP, bas-carbone | prix (1er Prix), projets, outils et normes |

Points à trancher :
- **Les 3 fiches ont exactement le même squelette** (philosophie, chiffres, projet majeur, parcours, bénévolat, atouts, compétences, formation, passions). Telles quelles, les templates se ressembleraient encore. Proposition : choisir par persona les sections activées (ex. Clara : atouts + stats + bénévolat, sans certification ; Thomas : projets + certifications + open source, sans bénévolat ; Sarah : prix + projets, sans stats).
- Les 3 personas sont « confirmés » : pas de junior ni de reconversion. Un 4e profil plus tard si besoin.
- Nettoyage des données : le `$2\,400\text{ m}^2$` de Sarah est du LaTeX, à écrire « 2 400 m² » ; « Grand Enseigne » → « Grande enseigne » ; le seed actuel de Clara diffère de sa fiche (à aligner).
- Vérifier que chaque bloc a un module équivalent : philosophie → `buildPhilosophyModule`, chiffres → `buildStatModule`, projet → `buildProjectModule`, bénévolat → `buildVolunteeringModule`.

## Phase 1 — Structure

- Un type `DemoProfile` (données du CV côté form, sans IDs DB) dans un dossier dédié, ex. `src/features/models-list/demoProfiles/`.
- Le seed **dérive** de cette source (mapping vers `CvSaveService` + tags / compétences) au lieu de redéclarer le contenu.
- `galleryDemoValues` devient le persona par défaut + un sélecteur `getDemoProfile(id)`.
- Test : chaque persona passe le schéma Zod `CvFormValues` ; IDs `clientKey` uniques.

## Phase 2 — Contenu

Pour chaque persona : header, description, expériences (missions + chiffres), formations, langues, compétences, et **2-3 sections spécifiques** (certifications, projets, publications, bénévolat, prix…).
Règle : deux personas ne remplissent jamais exactement les mêmes sections.
Textes en français, sans donnée réelle (noms, entreprises, mails fictifs).

## Phase 3 — Association templates

- Table `templateName → personaId` (défaut : Clara). Critères : template sobre ↔ profils corporate / santé, créatif ↔ profils design / com, 2-col sidebar ↔ profils riches en compétences, etc.
- Test : tout template seedé a un persona valide.

## Phase 4 — Seed

- Un CV par persona sur le compte de démo (idempotent, pas de doublons au re-seed).
- Vérifier que `npm run seed` et `seed:templates` restent non destructifs.

## Phase 5 — Vignettes

À faire avec la tâche « Regénérer toutes les vignettes templates » : même jeu de données **par template**, fond neutre.

## Phase 6 — Photos (en dernier)

- Photo propre à chaque persona, droits à trancher (IA / stock avec release / shooting).
- Fichier de traçabilité des licences.
- Les personas fonctionnent sans photo en attendant (`photo: null`).

## Hors périmètre

- Pas de nouveau template, pas de refonte de l'éditeur.
- Pas de logique IA / pricing.

## Tests (obligatoires, cf. AGENTS.md)

- Schéma valide pour chaque persona.
- Unicité des `clientKey`.
- Association template → persona complète.
- Seed idempotent (si testable sans DB, sinon test du mapping pur).
