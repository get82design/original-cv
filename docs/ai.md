# IA (Gemini) : quotas, crédits, résultats

Comportement **live**, appliqué côté serveur. Règles générales (plans, DL, templates, RGPD) : [`business-rules.md`](./business-rules.md). Paiements Stripe : [`billing.md`](./billing.md).

Fichiers clés : `src/services/ai/` (`geminiService`, `aiBillingService`, `cvImportQuota`, `cvImportService`, `aiResultService`), `server/api/routers/ai.router.ts`, `src/services/france-travail/` (fiche métier).


Features (`AiFeature`) : `IMPORT_CV` \| `REVIEW_CV` \| `REWRITE_SECTION` \| `COVER_LETTER` \| `MATCH_JOB` \| `MATCH_ROME_FICHE`

## Import CV (`IMPORT_CV`)

- Pas de débit `AiFeaturePrice` — quotas fenêtres glissantes (`src/services/ai/cvImportQuota.ts`) :

| Fenêtre | Max |
|---------|-----|
| 24 h | 2 |
| 7 j | 5 |
| 30 j | 10 |

- Check **avant** Gemini : `assertCvImportQuota` ; succès → log `AiEvent` (`IMPORT_CV`)
- Annulation : le client coupe la requête, le `signal` tRPC arrête l’appel Gemini (`CancelledError`). Un import annulé ou trop long n’est pas décompté.
- Compétences : placées dans la section que le modèle affiche (`skill`, `tag` ou `competence`), voir `mapImportDraftToCvDatas.ts`.

## Délai maximum

- `withDeadline` (`geminiService`) : un seul délai par demande, nouvelles tentatives comprises. Import 120 s, autres fonctions 90 s, ping 20 s.
- Dépassement : `TimeoutError` → `GATEWAY_TIMEOUT`, avant tout débit, journalisé dans les erreurs API de l’admin.

## Features facturées (crédits)

- `REVIEW_CV`, `REWRITE_SECTION`, `COVER_LETTER`, `MATCH_JOB`, `MATCH_ROME_FICHE` via `aiBillingService`
- Fiche métier ROME (lecture seule, autocomplete + fiche) : gratuit, API France Travail — pas de débit crédits
- Comparaison CV ↔ fiche ROME : `MATCH_ROME_FICHE` (crédits, même logique free/paid que match-job)
- Tarifs DB : `AiFeaturePrice` (`costFree` / `costPaid`, null = option absente)
- Paiement : `AiPaymentMethod` `FREE` → consomme `freeDownloadsRemaining` ; `PAID` → `downloadCredits`
- Pattern : `assertCanPay` **avant** l’appel ; `consumeAndLog` **après** succès (re-check solde + `AiEvent` + incrément `iaRequestsUsed`)
- **Jamais** débiter uniquement côté client

## Résultats IA conservés (`AiResult`)

- Chaque sortie des 5 features payantes est conservée pour que l’utilisateur la revoie (onglet IA de l’éditeur, rechargé à l’ouverture du CV). Pas de re-génération ni de débit à la relecture.
- Écrite **côté serveur dans la même transaction que le débit** (`consumeAndLog({ result })` → `aiResultService.createInTx`) : payé ⇒ conservé, jamais écrit par le client. `payload` validé par `aiResult.schema` (une ligne dont la forme a changé est ignorée à la lecture).
- Rattachée à un **CV** (`cvId`, ownership vérifié **avant** l’appel Gemini). CV pas encore enregistré : `cvId` null, puis `ai.attachResults` au premier enregistrement.
- Rétention : plafond **50 résultats par CV** (les plus anciens sont supprimés à l’écriture) + suppression unitaire / « Tout effacer ». Supprimés avec le CV et avec le compte (cascade), inclus dans l’export RGPD (`aiResults`).
- Reformulation : conservée **à la génération** ; `appliedAt` posé à l’application au CV (information seulement : elle reste applicable depuis l’onglet IA, sans nouveau débit). Affichage « Générée le … ».
- Distinct de `AiEvent` (journal de stats sans contenu, `userId` null après purge).

## Compteur IA user

- `iaRequestsUsed` incrémenté sur usages logués / billables
- `resetIaRequests` / `lastIaReset` existent (admin / reset manuel) — pas de plafond mensuel : la cible 30/mois est abandonnée au profit des crédits mensuels d’abonnement (voir [`targets.md`](./targets.md))
