# TODO — Original CV

Liste vivante à **alimenter et valider ensemble**.  
Convention : `[ ]` à faire · `[x]` validé (code + accord produit) · `(?)` à trancher.

**Liens** : [roadmap V1 (archive)](./docs/archive/v1-roadmap.md) · [business rules](./docs/business-rules.md)

---

## Comment on l’utilise

1. On ajoute / coche ici **avant** de coder un gros morceau.
2. Une ligne = un résultat user-visible (ou une décision doc).
3. Si une ligne bouge de version → on la déplace, on ne la laisse pas en double.
4. L’agent **ne code pas** une section tant qu’on n’a pas dit d’implémenter.
5. **Fin de chaque version** : passer la checklist légal (section dédiée) — light en preprod ; **complète à l’ouverture prod (fin V3)**.

---

## V1 — Finition parcours

Critère done : créer/sauver CV → DL gratuit/payant → IA review/rewrite/lettre — **sans** entrée menu morte (sauf « bientôt ») + **RGPD min**.

### Socle déjà livré (ne pas rouvrir sans bug)

- [x] Back / BDD / services / API / schemas CV & profil
- [x] Login / register (+ providers, mdp oublié)
- [x] Home + catalogue modèles
- [x] Éditeur : créer / save / validation / aperçu / 2 pages
- [x] Layout 1 col + 2 col sidebar (+ reverse)
- [x] Undo / redo (`CvFormHistory`)
- [x] Profil ↔ CV (sync explicite) + aperçu CV profil
- [x] IA : import / relecture / reformulation
- [x] Admin vie produit (dashboard, users, DL, templates, errors, AI logs, prix)

### Éditeur CV — mise en page

- [x] Header split 2-col (`headerPlacement: "split"`) — variantes via `sectionHeader`
	- `HeaderSplitOne` (registre `{ kind: "split", Sidebar, Main }`) ; Berlin seed corrigé
	- `headers/HeaderSplitOne` + `utils/cvHeaderPlacement` (ids de mesure + hauteurs réservées)
	- `headerPlacement` figé par le template : pas d’UI utilisateur (cf. décisions)
	- doc : [`docs/cv-layout-config.md`](./docs/cv-layout-config.md)
- [x] Tests pagination impactés (`cvPage` / packing 2-col) — `cvHeaderPlacement.test.ts`
- [x] Headers split / sidebar supplémentaires (V3, premium) : `HeaderSplitThree` (grand nom + pastille ajustée au texte, formes derrière la photo) et `HeaderSidebarThree` (bandeau couleur pleine largeur de colonne, photo à cheval)
	- réglage layout `sidebarFooter` : décor de fin de CV en bas de sidebar, dernière page seulement (`SidebarFooterShape`, réserve 96 px en pagination)
	- doc : [`docs/cv-layout-config.md`](./docs/cv-layout-config.md) §3–§4

### Éditeur CV — dock / UX

- [x] Modal « Tips » — `DialogCvTips` + contenu extrait dans `cvTips.ts` (`media` prêt pour les captures)
	- SpeedDial sorti du garde `profile` : seule l’entrée « Données du profil » reste conditionnelle
- [x] QR code → label « (bientôt) » + toast d’info (pas d’action vide) — vraie feature en **V4**
- [x] Fiche métier → label « (bientôt) » + toast d’info (pas d’action vide)

### Téléchargement

- [x] 3 variantes footer / fond logo au DL **gratuit**
	- `minimal` / `band` / `corners` — mention « Édité sur originalcv.fr » (texte noir) + logo teinté
	- décor sous la signature, dans `[data-cv-signature]` (export payant retire tout)
	- logique pure `cvSignatureVariants.ts` + tests ; contexte session (pas de save)
	- `(?)` polish UI des variantes (hauteurs / triangles) — on y revient si besoin
- [x] Choix de la variante dans le dialog DL avant capture preview
	- vignettes CSS ; recapture aperçu avec logo après 2 rAF (`waitForNextPaint`)
- [x] Modale bienveillante si re-DL &lt; 10 min (avertir avant débit)
	- `DialogRecentDownloadWarn` ; flag `recentDownloadWarn` via `getDownloadStatus({ cvId })`
- [x] Limite **~3 téléchargements / jour / CV** (anti-spam / anti-scraping) — assert serveur + message FR
	- fenêtre glissante 24 h ; `assertCvDailyDownloadLimit` + UI `dailyLimitReached`

### IA

- [x] Lettre de motivation bout-en-bout (Gemini + `ai.router` + client + tests)
- [x] Smoke : review + rewrite + lettre avec débit crédits

### RGPD min (obligatoire V1)

- [x] Suppression de compte exposée en UI + cascade réelle (Profile, CV, unlocks, grants…)
- [x] CGU + politique de confidentialité accessibles (même v1 basique)
	- pages `/cgu`, `/politique-de-confidentialite`, `/mentions-legales` ; footer ; case à cocher register (email/password)
	- **À faire** quand OAuth Google/GitHub sera vraiment activé : faire accepter CGU/privacy **avant** `signIn` (aujourd’hui les boutons OAuth bypassent la case)
- [x] Audit rapide : CV public privé par défaut + `noindex` si page publique existe
	- **OK** `isPublic Boolean @default(false)` (Prisma) + tests `__tests__/test-prisma/cv.test.ts`
	- **OK** aucune page publique CV en V1 (`pages/cv/[id]` = éditeur auth) → `noindex` N/A pour l’instant
	- **V4** (page `/cv/[slug]` ou équiv.) : **obligatoire** `<meta name="robots" content="noindex, nofollow">` + partage opt-in seulement
- [x] Stats admin : pas de PII inutile dans les agrégats (revue ; durcissement anonymisation si besoin)
	- **Dashboard** (`adminDashboardService`) : compteurs / `groupBy` (users, DL, IA, templates, couleurs…) — **pas d’emails**
	- **Listes ops** (users, DL, AI events, errors, unlocks, credit logs) : email visible — **volontaire**, réservé `ADMIN` (`adminProcedure`)
	- **V1** : pas d’anonymisation des listes (sinon support inutilisable) ; pas d’IA « query mes data » (freeze admin **out**)
	- Post-delete : events déjà en `SetNull` sur `userId` (lignes « Anonyme » côté UI)

### SEO catalogue (V1 light)

- [x] SEO liste `/modeles` — title / description / OG / Twitter / JSON-LD `CollectionPage` (Pages Router)
- [x] Champ `slug` unique sur `CVTemplate` (+ seed + backfill migration)
- [x] Pages détail `/modeles/[slug]` marketing légère (texte + vignette + CTA) — SSR Pages Router
- [x] `robots.txt` + `sitemap.xml` dynamiques ; `noindex` pages privées + **gate** `SEARCH_INDEXING_ENABLED`
	- défaut = **fermé** (`Disallow: /` + meta `noindex`) jusqu’au feu vert prod
	- ouvrir : `SEARCH_INDEXING_ENABLED=true` (sitemap catalogue + `index,follow` pages marketing)
- [x] **Décision** : pas de migration App Router — SEO light suffisant en Pages Router (pas de hybride V2)

### Admin (freeze V1)

- [x] Doc / accord : **in** = dashboard, users, DL, templates, AI events, errors, credit logs, prix
- [x] Doc / accord : **out** = Stripe, GA, funnel visits, IA « query mes data »
- [x] Smoke admin sans ouvrir de nouveau chantier

### Clôture V1

- [x] Smoke parcours complet (voir critère done)
- [x] Checklist légal fin de version — **light** (preprod, pas d’ouverture commerciale)
	- relire CGU / privacy vs produit live ; smoke suppression compte
	- mentions (SIRET / hébergeur), URSSAF, Stripe, cookies analytics → **reportés ouverture prod (fin V3)**
	- placeholders mentions + bandeau amber OK jusqu’à la prod
- [x] Sync canvas + ce fichier
	- carte `avancement-v1.canvas.tsx` recalée **2026-10-24** : V1–V2 100 % · V3 paiements (packs, unlock, slot, guest) + PDF Browserless + RGPD (export / soft-delete / stats) + AiResult + 11 premium seedés · reste phase 3/4 premium, vignettes, tips, mobile, plafonds crédits, légal prod
	- rapport `templates-catalog-report.canvas.tsx` aligné sur l’inventaire : 61 seeds, 11 premium (revue 2026-10-24)

---

## V2 — Enrichissement produit

**Ordre de travail** (validé 2026-09-29) :

1. DnD / layouts 2 cols (`TwoColumnCenter` 50/50 + preuve Vienna) → smoke
2. CRUD couleurs / catalogue admin *(// possible avec 1)*
3. Volume templates — **livré** (50 seeds gratuits en V2 ; **+3 premium en V3** → 53) ; logos palette — **livré** ; favicon brand — **livré** ; templates `isPremium` → **V3**
4. Onboarding stepper + opt-out compte · Tips (guide dans `DialogCvTips`) — **livré** ; illustrations → **V3**
5. `match-job` → fiche métier France Travail
6. Smoke + checklist légal light

### Éditeur CV

- [x] `TwoColumnCenter` — 2 colonnes **50 % / 50 %** (≠ SideBar 3/8+5/8)
	- même modèle de colonnes `0` / `1` que `TwoColumnSideBar`
	- template preuve **Vienna** (`HeaderOne` + `headerPlacement: "top"`, sans `sidebarTheme`)
	- doc config : [`docs/cv-layout-config.md`](./docs/cv-layout-config.md)
- [x] Headers split branchés sur `sectionHeader` (`HeaderSplitOne` + registre mono|split) — Berlin corrigé
- [x] Volume templates — **50** seeds gratuits (cible ~25 dépassée) ; **53** depuis les 3 premium V3 (Valencia, Seville, Rome)
	- inventaire vivant : [`docs/cv-templates-catalog.md`](./docs/cv-templates-catalog.md) (à tenir à jour à chaque seed)
	- création structure = **seeds** pré-prod ; admin = flags catalogue seulement (pas de builder)
	- modèles `isPremium` : **Valencia**, **Seville** (V3, 2026-10-13) — prix + Price Stripe en admin
- [x] Logos couleurs — signature CV teintée sur toute la palette (`logoTokensForCv`) ; logo site figé teal
- [x] Favicon brand — `public/favicon.ico` + `public/favicon.svg` + `public/apple-touch-icon.png` (180×180, nom exigé par iOS) ; liens dans `_document`
- [x] Onboarding guidé « première utilisation » (stepper) — **≠** modal Tips
	- comptes connectés : checkbox « ne plus afficher » (préférence persistée)
	- `hideCvOnboarding` sur `User` ; auto-open `CvEditor` ; prefs profil pour réactiver
	- contenu : `cvOnboarding.ts` + `DialogCvOnboarding` (5 steps)
- [x] Tips : accès **persistant** au guide onboarding dans `DialogCvTips` (SpeedDial) — **validé**
	- section « Guide de l’éditeur » = même source `CV_ONBOARDING_STEPS` que le stepper
	- conseils rédaction (`cvTips.ts`) + Accordion (1 panneau ouvert)
	- illustrations / captures → **reporté V3** (`public/tips/`, `media` déjà prévu dans `cvTips.ts`)

### Profil

- [x] Recover CV → profil — **socle déjà livré** (`mapCvToProfileFormValues` + action par CV dans `ProfileCvsCard`, header inclus)
- [x] Smoke recover en clôture V2 (régression uniquement si bug remonté) — **validé**

### IA / emploi

- [x] Comparer à une annonce (`match-job`) — sortir du `comingSoon`
	- `AiFeature.MATCH_JOB` + seed `costPaid: 2` ; `DialogMatchJob` ; `ai.matchJob` / `geminiService.matchJob`
- [x] Fiche métier France Travail (vraie intégration)
	- API ROME 4.0 (Métiers + Fiches) ; autocomplete `appellation/requete` ; dialog + cache RQ
	- IA optionnelle `MATCH_ROME_FICHE` (écarts CV ↔ fiche)

### Admin / ops

- [x] CRUD couleurs / catalogue admin
	- [x] Writes `color.create|update|delete` → `adminProcedure` ; `findAll` reste **public** (éditeur)
	- [x] Page admin UI `/admin/colors` + liens dashboard
	- [x] Reorder `order` (`color.move` up/down)

### Clôture V2

- [x] Smoke parcours (3-col si livré, DL, IA dont match-job, recover profil)
- [x] Checklist légal fin de version — **light** (même logique preprod que V1 ; ouverture prod = V3)
	- relire CGU / privacy vs produit live ; suppression compte inchangée (delete immédiat, pas de nouvelle PII persistée)
	- privacy : France Travail (intitulé / code ROME seulement) + fournisseur d’IA pour match annonce / fiche
	- mentions (SIRET / hébergeur), URSSAF, Stripe, cookies analytics → **reportés ouverture prod (fin V3)**
	- placeholders mentions + bandeau amber OK jusqu’à la prod

---

## V3 — Premier euro (Stripe + vrai PDF)

**Ordre de travail** (validé 2026-10-07) :

1. Stripe pack (compte connecté) + webhook → `downloadCredits` — **livré**
2. Admin ventes / commandes / refunds (socle)
3. Browserless PDF ATS + jobs / timeouts — **socle livré** (Fake + jobs async) ; Chrome réel quand clé dispo
4. Templates `isPremium` + unlock € + gating options — **code livré** (2026-10-13) ; **2 templates premium seedés** (Valencia, Seville) et **mis en vente** (prix + Price Stripe en admin, smoke test validé 2026-10-13)
5. Micro-achat slot CV (3 €) — **livré** (2026-10-15, testé en local)
6. Guest / localStorage + paywall
7. Vignettes PNG + illustrations Tips (parallèle possible avec 3)
8. RGPD : export, soft-delete 30 j, compteur suppressions — avant ouverture publique
9. Persistance BDD des sorties IA (fait)
10. Acquisition : funnel (fait), GA4 `(?)`, croisement trafic `(?)`
11. Réflexion plafonds crédits (doc) + checklist légal ouverture prod

Rien ne sort de cette version. Les `(?)` se tranchent au moment de la ligne, pas avant.

### Paiements

- [x] Stripe pack crédits (compte connecté) + webhook → crédits
	- Checkout hébergé depuis le profil ; Price Stripe collé sur le pack en admin (le prix € reste l’affichage)
	- `checkout.session.completed` crédite `downloadCredits` et `freeDownloadsRemaining` une seule fois (`Order`)
- [x] Unlock € template (compte connecté, prix unique — pas de prix visiteur différent)
	- `billing.createTemplateUnlockCheckout` : Price Stripe collé sur le template en admin (`CVTemplate.stripePriceId`), commande `TEMPLATE_UNLOCK` en `PENDING`
	- webhook `checkout.session.completed` : `UnlockedTemplate` (`STRIPE`) + cadeaux `unlockGifts`, une seule fois (idempotent par session) ; déjà débloqué = payé sans re-cadeau
	- refund intégral : unlock `STRIPE` révoqué + cadeaux repris (plancher 0) ; partiel = statut seulement ; unlock `GIFT` / `CREDITS` préexistant jamais touché
	- UI : « Débloquer pour X € » sur `/modeles/[slug]`, « Payer X € » dans le dialogue de téléchargement (éditeur + profil) ; retour via `returnPath` (chemin interne validé)
- [x] Mise en vente des 2 templates premium (**Valencia**, **Seville** — `isPremium` posé au seed) : prix, Product / Price Stripe, `priceCents` + `stripePriceId` en admin, smoke bout en bout en mode test (achat, webhook, déblocage, PDF) — validé 2026-10-13
	- ~~à refaire après chaque re-seed~~ : le seed est désormais un upsert, prix / Price Stripe conservés
- [x] Admin ventes / commandes / refunds (socle)
	- commande dès l’ouverture du Checkout (`PENDING` → `PAID` / `EXPIRED` / `REFUNDED`)
	- liste `/admin/orders` + cartes CA / commandes / remboursements
	- refund Stripe : reprise des crédits encore là si intégral (plancher 0), partiel = statut seulement
- [x] Micro-achat **slot CV** (3 €) / `extraStorageSlots` — livré et testé en local (2026-10-15)
	- à faire en prod : créer le Price Stripe (3 €) et le coller en admin (`/admin/billing` → Micro achat → Emplacement CV)
	- `billing.createCvSlotCheckout` → `Order` `CV_SLOT` ; webhook `+1 extraStorageSlots` (idempotent par session) ; limite CV = `maxCvs + extraStorageSlots`
	- refund intégral : slot repris sans passer sous le nombre de CV existants ; partiel = statut seulement
	- achat aussi en crédits payants / gratuits (coûts réglés en admin, vide = non proposé)
	- suivi `CreditSpend` (slot + template en crédits) et page admin `/admin/credit-spends`
	- UI : bloc « Acheter un emplacement » dans `DialogCvLimitReached` (€ désactivé si Price non configuré, crédits désactivés si solde insuffisant)
	- profil : carte « Vos CVs » avec compteur `used/limit`, actions au survol (voir / modifier / récupérer), « Créer un nouveau CV » si slot libre, « Ajouter un emplacement » (`DialogBuyCvSlot`)
	- pas d’historique `CreditSpend` avant la mise en place ; usages IA hors tableau (restent sur `AiEvent`)
- [x] Guest / sans compte (localStorage, pas de save, paywall DL) — **avec** Stripe — livré 2026-10-15, **à tester bout en bout** en mode test
	- impression unique sans logo : prix du catalogue pour un premium, réglage admin `guestPdf.*` sinon ; sans crédit ni cadeau
	- snapshot du CV figé à l'ouverture du Checkout (`GuestPdfPurchase`), PDF généré après paiement seulement, snapshot purgé ensuite, lien `/telecharger/[token]` + email
	- à faire en prod : créer le Price Stripe de base et le coller en admin (`/admin/billing` → Micro achat → Impression sans compte)
	- à faire : purge planifiée des achats expirés (30 j), rattachement commande guest → compte par email ; `/admin/orders` affiche « Invité · email » et la recherche couvre l'email Checkout

- [x] **Promotions** : trois niveaux, appliqués **côté serveur** (jamais un prix calculé par le client) — livré 2026-11-09, **à tester bout en bout** en mode Stripe test
	- [x] promo sur un article (pack de crédits, template premium, slot CV) : prix barré + prix promo, dates de début / fin
	- [x] promo sur l’ensemble du site (ex. −X % sur tout le catalogue payant, période définie)
	- [x] code promo saisi au paiement : validité, plafond d’utilisations global et par compte, périmètre (article / site) ; **pas de cumul** (la meilleure remise entre l'automatique et le code)
	- [x] cadrage : modèle `Promotion`, coupon Stripe éphémère (Price d'origine conservé), trace sur `Order` (prix payé vs catalogue), refund intégral = plafond libéré
	- [x] admin : `/admin/promotions` (création / modification / activation) + stats d’usage
	- [x] doc `docs/business-rules.md` + tests (calcul du prix final, expiration, plafonds d’usage, concurrence)
	- à faire : champ code promo pour l'emplacement CV ; prix promo sur les autres entrées d'achat d'un template (éditeur, profil) ; promos sur l'impression invité (`GUEST_PDF`) ; recherche dans le sélecteur de template de l'admin (50 premiers premiums)

- [x] **Livre des recettes** (compta micro-entreprise) : carte en haut de `/admin/orders`, période mois / trimestre / année (heure de Paris), totaux encaissements / remboursements / CA, export CSV — livré 2026-12-07 (`adminRevenueBookService`, doc `billing.md`, tests)
	- à faire : lancer `npm run test:db` (tests base non exécutés à la livraison) ; activer les reçus Stripe avec la mention « TVA non applicable, art. 293 B du CGI » avant ouverture prod

### Infra PDF

- [x] Jobs async `PdfJob` + polling UI + débit **après** succès (`pdfJobService`, tRPC `pdf.*`)
- [x] Provider Fake (PDF minimal ATS) — DL livre un vrai fichier
- [x] Browserless branché (token + `PDF_PRINT_BASE_URL` via tunnel Cloudflare en local) — smoke `/render/cv` → PDF OK
- [x] Page print = layouts éditeur (`CvPrintDocument` + GSSP `formValues`) — smoke ~275 Ko vs stub ~48 Ko
- [ ] Polish print template-par-template si écarts pixel (hors pipeline commun)
- [x] Timeouts / garde-fous charge (1 job actif / CV, plafond 3/24 h au start)

### IA (optionnel V3)

- [x] Persistance BDD des sorties IA (`AiResult`) : review / lettre / rewrite / matchs, par CV, plafond 50, export + purge RGPD
- [x] **Import de CV en PDF cassé dans les tests** (constaté et corrigé le 2026-12-23) : 4 tests en échec (`cvImportService.test.ts` ×3, `pdfToImages.test.ts` ×1), message `this.canvasFactory.getNoAlphaContext is not a function`
	- cause : `pdfjs-dist` 6.5.438 incompatible avec `unpdf` 1.9.1
	- corrigé : `unpdf` 3.1.0 + `pdfjs-dist` 6.5.438 (`@napi-rs/canvas` 1.2.1 inchangé), `pdfToImages.ts` adapté ; les tests PDF passent et un CV fictif est bien converti en image
- [ ] Essayer l’import d’un CV en PDF de bout en bout dans l’appli (appelle Gemini) : pas encore fait depuis la mise à jour du 2026-12-23
- [ ] Test instable « update lastIaReset date » (`UserService.test.ts`) : écart de 2 ms, probablement entre l’horloge de la base et celle de Node (constaté le 2026-12-23)

### RGPD (V3)

- [x] Audit suppression (2026-10-16) : fichiers PDF des anciennes versions et fichiers d'un CV supprimé restaient dans le stockage → corrigé (`deleteByPrefix`, suppression immédiate à la suppression d'un CV ou du compte, une seule version de PDF conservée, client Stripe supprimé)
	- à faire : mentionner dans la politique de confidentialité les sauvegardes (rotation) et les paiements conservés (comptabilité) ; `ApiErrorEvent.message` peut contenir du texte libre (risque faible, à surveiller)
	- à faire : purge des anciens fichiers orphelins déjà présents en prod (un passage unique par préfixe utilisateur)

- [x] Export / portabilité : bouton « Télécharger mes données » (JSON : compte, profil, CV, achats, historique) — `exportUserData.ts`, zone profil
	- à faire (optionnel) : ZIP avec PDF / photos (nécessiterait une dépendance zip)
- [x] Soft-delete compte + délai de grâce **30 j** (réactivation à la connexion / purge CRON `/api/cron/purge-deleted-accounts`)
	- à faire : brancher le planificateur (ex. Vercel Cron quotidien) + variable `CRON_SECRET` en prod ; mentionner les 30 j dans la politique de confidentialité ; abonnement Stripe actif non résilié pendant la grâce (V4)
- [x] Admin : compteur **agrégé** de suppressions de compte dans le temps (dashboard, section « Suppressions de compte »)
	- table `AccountDeletionEvent` (`REQUESTED` / `RESTORED` / `PURGED` + date) **sans aucun lien vers User** — `deletedAt` seul ne suffisait pas (effacé à la réactivation, ligne supprimée à la purge)
	- le compteur démarre à la mise en prod : les suppressions antérieures n'ont pas d'événement
	- à faire (optionnel) : série journalière / graphique

### Catalogue / assets

- [x] Regénérer **toutes** les vignettes templates en PNG propres (`public/assets/img/{Name}.png`) — `npm run thumbnails` (dev server lancé) : page `/render/vignette/[template]` + Chrome headless, profil exemple par template, 600 px de large ; 61 PNG régénérés
	- aujourd’hui = screenshots à l’arrache (catalogue + fiches `/modeles/[slug]`)
	- cible : rendu A4 cohérent (même jeu de données démo, fond neutre, pas de chrome UI)
	- `(?)` script / export automatisé depuis l’éditeur (html-to-image / Browserless) vs batch manuel soigné
- [ ] Tips : illustrations / captures (`public/tips/`, + `srcDark` si besoin)
	- [x] Copy enrichie : 5 groupes / 22 tips (prise en main éditeur dont Sync, assistant IA « compte requis », télécharger) — `cvTips.ts` + `__tests__/features/cv-editor/cvTips.test.ts`
	- [x] Captures prioritaires : `sync-reglages`, `bouton-plus`, `clic-element` (clair + sombre, `public/tips/`, branchées via `media` dans `cvTips.ts`) ; reste éventuellement le guide onboarding et les autres tips
	- [x] Rendu de la modale (6 accordéons, images, clair / sombre) validé

- [ ] **Profils exemples variés** — 5 profils (Clara vente, Thomas dev, Sarah architecte, Inès santé, Lucas marketing junior) ; plan [`docs/archive/plans/profils-exemples-v3.plan.md`](./docs/archive/plans/profils-exemples-v3.plan.md), contenu [`profils-exemples-contenu.md`](./docs/archive/plans/profils-exemples-contenu.md)
	- [x] Source unique par persona : `src/features/models-list/demoProfiles/` (toutes sections remplies, le template choisit ce qu’il active ; compétences / skills / tags issus d’une même liste)
	- [x] Réglages d’affichage repris du template (`applyTemplateItemSettings`) : tailles et couleurs par section comme avant
	- [x] Association template ↔ profil : table explicite `DEMO_PROFILE_BY_TEMPLATE` (61 templates, un test vérifie qu’elle est complète)
	- [x] Seed : 1 CV par profil (`seed.demoCvs.ts`, idempotent, test base inclus)
	- [x] Vignettes : `npm run thumbnails` (dev server lancé, Chrome via `playwright-core`, attend `data-pdf-ready`) — 61 PNG de 600 px ; à relancer après chaque changement de template, de profil ou de photo (`-- --only=nom`)
	- [x] Coordonnées fictives : `@example.com` + plage `06 39 98 xx xx` `(?)` vérifier la plage sur le site de l’Arcep
	- [x] Mention « photos générées par IA » sous la galerie `/modeles` + clause photo dans CGU et privacy (brouillons à faire relire)
	- [x] **Regénérer les 5 portraits avec mon compte Gmail perso** (pas le compte pro payé par l’entreprise : conditions Workspace / droits de l’employeur incertains) — fait le 2026-12-23
		- 5 fichiers de `public/assets/demo-profiles/` remplacés (mêmes noms, 512×512), générés avec Gemini
		- `photoSources.ts` à jour : date, compte Google personnel, justificatifs ; modèle d’image Gemini exact **non connu**
		- conditions de Google capturées (2 PDF), `npm run demo-photos:check` OK, `npm run thumbnails` relancé : 61 vignettes régénérées
	- [x] Ranger les 2 PDF des conditions de Google dans `Documents/OriginalCV-preuves/google-ia-generative/`, sans les réenregistrer (empreintes SHA-256 dans `photoSources.ts`) : `conditions-google-2026-12-23.pdf` et `conditions-google-page-2026-12-23.pdf` — fait le 2026-12-23
	- [x] Textes coupés sur certaines vignettes (42 modèles sur 61 : e-mail, entreprise, outils d’un projet, école / ville, expertises) — corrigé le 2026-12-23
		- à la source, donc aussi dans l’éditeur et le PDF : `TextareaCv` a un mode `singleLine` (le texte trop long passe à la ligne au lieu d’être coupé) ; 61 vignettes régénérées et contrôlées, nombre de pages inchangé
	- [x] Nom presque illisible sur la sidebar sombre de Bilbao, Naples, Glasgow et Toronto (contraste de 1,1 à 1,5) : le nom suit maintenant le texte de la colonne (blanc, 6,2) — corrigé dans les seeds le 2026-12-23
		- [ ] lancer `npm run seed:templates` sur chaque base pour que la galerie et les nouveaux CV en profitent ; les CV déjà créés gardent leur couleur
	- [ ] Autres champs sur une ligne (certifications, bénévolat, publications, langues, réseaux…) : un texte très long peut encore y être coupé ; rien de coupé avec les profils exemples
	- [ ] Droits des portraits IA : faire confirmer (juriste) la propriété et l’usage commercial des images générées — les conditions de Google du 30 juillet 2026 disent que Google ne revendique pas la propriété des contenus originaux générés, mais cela ne garantit ni droit d’auteur ni exclusivité (voir checklist légale)
	- [x] Tests : toute la suite relancée le 2026-12-23 après les portraits, l’import PDF, les textes coupés et les noms : 4789 / 4789 (390 fichiers)

### Différenciation templates premium (V3)

Catalogue V2 = **gratuit** (50 seeds) ; V3 ajoute **2 premium** (Valencia, Seville) et les options réservées aux payants : le download premium est refusé sans `UnlockedTemplate`.

V1 = split partagé ; **gating options = chantier V3** (socle livré, voir ci-dessous).

- [x] Modèle produit : options premium (liste figée dans `premiumOptions.ts`)
	- **livrée** : deuxième police (`typography.secondaryFont` + cibles `secondaryFontTargets` : nom, sous-titre, titres de sections — jamais le corps) ; catalogue dédié de 15 polices originales dont 6 manuscrites
	- **écartée** : décoration des titres (reste gratuite)
	- **à venir** (à ajouter au catalogue quand développées) : compositions inédites, image de fond
	- nouveaux headers `HeaderSplitThree` / `HeaderSidebarThree` : livrés **dans les 2 templates premium** (le template premium porte la valeur) ; pas encore une option `premiumOptions` séparée pour un template gratuit
- [x] Données catalogue : `CVTemplate.capabilities` (JSON, `null` = toutes les options premium ; gratuit = aucune ; liste = restriction)
- [x] UI éditeur : « Police des titres » (choix + cibles), cadenas « Réservée aux modèles premium » sinon ; option retirée au changement de template
- [x] Serveur : `assertLayoutAllowed` au save (layout envoyé, ou stocké si absent) et au download (`pdfJobService`) → `OPTION_PREMIUM_LOCKED`
- [x] Tests gating (fonctions pures, save, pdf job, rendu des variables de police)
- [x] Premiers templates **premium** seedés : **Valencia** (`HeaderSplitThree`, 2-col sidebar, pastille) et **Seville** (`HeaderSidebarThree`, bandeau couleur + décor `sidebarFooter`)
	- `PREMIUM_SEED_TEMPLATE_NAMES` → `isPremium` au seed ; `capabilities` = `null` (toutes les options)
	- 2 nouveaux headers (`HeaderSplitThree`, `HeaderSidebarThree`) + réglage layout `sidebarFooter` ; tests registre / seed
	- `(?)` options **exclusives** propres à ces 2 templates (au-delà de la deuxième police) : à trancher
- [x] Vérif visuelle Seville : PDF, signature vs décor de bas, CV sur 2 pages (le décor n’est que sur la dernière), réserve 96 px de la pagination sidebar sur toutes les pages — validé 2026-10-13
- [x] Seed templates non destructif (upsert, champs commerciaux préservés) + `npm run seed:templates` — plan [`docs/archive/plans/templates-premium-v3.plan.md`](./docs/archive/plans/templates-premium-v3.plan.md) §4.0.1
- [x] Écran admin pour éditer `capabilities` par template (`/admin/templates`, dialogue d’édition)
- [x] Registre de décors de page `layout.decor` (triangles de coin, traits de colonne, pied de sidebar) : schéma + module pur `cvDecor` + `CvDecorLayer` + branchement des 3 layouts + pagination + cohabitation avec la signature — plan phase 1, doc [`docs/cv-layout-config.md`](./docs/cv-layout-config.md) §4c
	- décors non gatés (valeur portée par le template premium) ; `sidebarFooter` converti en décor (rétrocompat Seville)
- [x] Template pilote **Rome** (3e premium) : `HeaderSplitFour` + décors (triangle d'accent qui suit la marge, trait de colonne décalé, bandeau de titre)
- [x] Phase 2 du plan (pilotée par le modèle 4) : photo en **losange** `stylePhoto: "diamond"` + bordure `photoBorder`, décor `footerBand` (bandeau de pied devant les colonnes), template premium **Athens** ; + **`bubble`** (cercle au coin bas-gauche cassé, à la place de l'arche du modèle 1 jugée peu esthétique) sur **Rome** avec bordure blanche ; ellipse, parallélogramme et la forme du modèle 5 ne sont **pas** ajoutées (le modèle 5 réutilise la photo carrée agrandie)
- [ ] Phase 3 du plan : headers et templates restants (cible ~10 premium, **dépassée : 11**) — **Santiago** (modèle 7 : `HeaderSplitNine`, bandeau qui traverse la page) livré ; **Bogota** (modèle 3 : `HeaderSplitEight`, photo à cheval sur la jonction) livré ; **Accra** (modèle 2 : `HeaderSplitSeven`, panneau d'arche `arch-panel`, police Poiret One imposée par le template, contacts empilés) livré ; **Quito** (modèle 6 : `HeaderSplitSix`, nom traversé par un trait de la couleur du CV (nuance de la sidebar), titres aérés `letterSpacing`) livré ; **Lima** (modèle 12, décor `svgShape` : vague `wave-duo` en haut-droit et bas-gauche, forme SVG provisoire à remplacer par les SVG Illustrator) livré ; **Venice** (modèle 11 : `HeaderTopOne`, description dans le header via `descriptionInHeader`) livré ; restent 14, 9, 6, 2, 13, 3, 8, 7, 5, police display / manuscrites (catalogue secondaire catégorisé + Poiret One) — **Nairobi** (modèle 8, 11e premium : `HeaderTopTwo` — carte arrondie en nuance -300 qui passe sous la photo, texte noir, 5 coordonnées sans icône ; panneau gris flottant `rounded-panel` + décor `offsetY` ; photo à contour blanc) livré
- [ ] Phase 4 du plan : fonds modifiables sur 2-3 templates (presets validés côté serveur), puis vignettes
- [ ] Composition inédite / image de fond : à faire dans les phases 3-4 (décors SVG dans le catalogue quand les fichiers seront prêts)

### Headers CV

- [x] Ajouter l’**âge** ou la **date de naissance** dans les headers du CV
	- champ profil (date de naissance) → affichage au choix : âge calculé ou date, dans les headers (éditeur + print PDF)
	- `(?)` option activable / masquable par l’utilisateur (donnée perso, RGPD : jamais affichée par défaut)
	- test obligatoire (calcul de l’âge, rendu header)

### Acquisition (optionnel V3)

- [x] Funnel produit sans GA complet *(reporté depuis V2)* — par cohorte (inscrits → profil → CV → DL → achat + branche IA), carte du dashboard admin ; visites avant inscription non mesurées
- [ ] GA4 / Search Console `(?)`
	- Préférer un outil de mesure d’audience **exempté de consentement** (Matomo en mode exempté, par exemple) : pas de bandeau, donc tout le monde est compté, et meilleure expérience utilisateur. Search Console : après mise en ligne uniquement (vérification du domaine).
	- Plus de liste publique CNIL des outils exemptés (supprimée en 2026, à confirmer sur cnil.fr) : c’est à l’éditeur du site de vérifier sa config avec l’[outil d’auto-évaluation CNIL](https://www.cnil.fr/sites/default/files/2025-07/outil_d_auto-evaluation_mesure_d_audience.pdf)
	- **Préparable avant la mise en ligne**
		- [ ] Choisir l’outil (Matomo : guide [Configurer Matomo pour la CNIL](https://matomo.org/wp-content/uploads/2026/04/Configurer-Matomo-pour-la-CNIL-FR.pdf), auto-déclaration éditeur, pas validation CNIL)
		- [ ] Remplir l’outil d’auto-évaluation CNIL pour la config retenue
		- [ ] Vérifier le contrat / les CGU du fournisseur : pas de réutilisation des données pour son propre compte (exclut GA4)
		- [ ] Config exemptée : finalité mesure d’audience seule, pas de suivi inter-sites, pas de User ID, modules hors audience désactivés (heatmaps, e-commerce), traceur ~13 mois sans renouvellement auto, conservation 25 mois max
		- [ ] Intégrer le script (preprod / local pour tester) + mention dans la politique de confidentialité (lié à « Mentions cookies / traceurs si analytics branchés », checklist légal)
	- **Après mise en ligne** : Search Console (vérification domaine), données réelles
- [ ] Croisement trafic ↔ signups / downloads `(?)`
	- [x] Source d’inscription stockée (UTM, sinon referrer externe) : `User.acquisition*`, **sans stockage navigateur ni bandeau** (lue sur `/register` / `/login`, OAuth via `utm_*` du callbackUrl), tableau par source sous le funnel admin
	- [ ] Appliquer la migration `20261208100000_add_user_acquisition` en dev / prod (`npm run db:migrate`)
	- Limite connue : le referrer est perdu si le visiteur navigue sur le site avant de s’inscrire → les liens de campagne doivent pointer vers `/register?utm_source=…`
	- Reste bloqué avant mise en ligne : croiser avec le trafic de l’outil d’audience (pas de trafic réel)

### Mobile (V3)

Objectif : app **utilisable** sur mobile, sans prétendre à l’égalité avec le desktop — le produit reste pensé et **poussé pour grand écran** (éditeur A4 / DnD).

- [x] Version utilisable en mobile (parcours complet : inscription, profil, choix du modèle, édition basique, téléchargement) — 2026-11-02
	- [x] Dashboard `/profile` refait mobile-first (bandeau + tuiles, prochaine étape, activité, CVs en grille) ; formulaire profil sorti sur `/profile/informations` (utilisable en petite largeur) — 2026-10-31
	- [x] `/profile/informations` mobile validé : ordre des cards, une colonne, gaps réduits, menus de cards ouverts, photo de profil dans le bouton du compte — 2026-11-01
	- [x] pages d’auth mobile validées (login, register, mot de passe oublié / reset) : carte pleine largeur `max-w-md`, `minHeight` au lieu de `height`, boutons OAuth empilés — 2026-11-02
	- [x] audit des écrans clés en petite largeur (catalogue, profil, dashboard, éditeur, achat crédits / packs) — testé OK — 2026-11-02
	- [x] éditeur A4 : mode dégradé mobile (feuille A4 mise à l’échelle `CvMobileScaler`, boutons déplacer section / item à la place du DnD, panneau de réglages mobile) — 2026-11-02 · **ne pas réécrire l’éditeur**
		- [x] validé sur vrai écran — 2026-11-02
		- reste éventuel : zoom au pincement
	- [x] message bienveillant invitant à passer sur grand écran pour l’édition fine (sans bloquer l’usage) — bandeau dans `CvEditor.tsx`
	- [x] tests de la bascule d’affichage de l’éditeur : décision breakpoints → mode (mobile < lg, panneau sticky < md, dock repliable lg / ouvert xl) extraite dans `cvEditorViewMode` (`utils/cvPage.ts`) + 6 cas dans `cvPage.test.ts` ; échelle A4 (`cvPageScaleForWidth`) déjà couverte — 2026-11-02

### Clôture V3

- [x] **Plafonds sur les 2 crédits** (`freeDownloadsRemaining` + `downloadCredits`) : **50** chacun — livré 2026-11-02 (`creditCap.ts`, refus avant Checkout, cadeaux tronqués, doc `business-rules.md`, tests) · reste éventuel : afficher le plafond dans l’UI (désactiver « Acheter » d’avance) et borner les packs admin
	- règles figées : refus **avant Checkout** si un pack dépasse un des deux soldes (message FR) · cadeaux `unlockGifts` / grants **tronqués** · pack déjà payé jamais tronqué au webhook · `Order` / `DownloadGrant` stockent le montant réellement accordé (refund cohérent) · abo V4 = stock mensuel **distinct**, hors plafond
- [ ] `(?)` Points ouverts du `readme` §9 — **reportés** : pack Pro vs Premium Plus 1 mois dépend d’un abonnement V4 pas encore défini, et la stratégie templates premium d’une offre pas encore définitive → à retrancher quand les abos (V4) et le catalogue premium seront figés. **CGV** (rétractation service numérique, remboursement) : projet en place le 2026-12-24, à faire valider avant ouverture prod (checklist légale)
- [ ] Checklist légal **ouverture prod** (mentions remplies, URSSAF, CGU / privacy à jour, Stripe pro, cookies si GA)

---

## V4 — Abonnements & CV en ligne

Package abo = vraie plus-value (récurrence + présence en ligne).

### Abonnements

Modèle figé dans [`readme.md`](./readme.md) §4 et [`targets`](./docs/targets.md) (cibles) : **paiement unique** 1 / 3 / 6 mois (−10 % / −25 %), **sans reconduction auto**, plus de terme « illimité ».

- [ ] Checkout unique par formule (Standard / Premium / Premium Plus × durée) → `subscriptionEnd = now + durée` (prolongation si abo actif)
- [ ] Renommage `PREMIUM_PLUS_IA` → `PREMIUM_PLUS` (migration Prisma + code + admin)
- [ ] Abo actif → DL **sans logo, sans débit de crédit**, dans le plafond 3 / 24 h / CV
- [ ] Crédits mensuels d’abo (stock **distinct** : 2 compteurs + début de cycle)
	- Standard 6 + 2 · Premium 10 + 4 · Premium Plus 20 + 6 ; remis à la valeur de la formule à chaque cycle (calé sur la date de souscription), pas de report, 0 à l’expiration
	- prélevés **en priorité** avant les crédits achetés ; jamais repris par un refund de pack
	- reset du cycle : CRON ou calcul paresseux à la lecture `(?)`
- [ ] Cadeau emplacements CV à vie (`maxCvs` porté à la cible) + 2 crédits payants par slot déjà possédé au-delà du 1er
	- one-shot **par formule** (grant unique `@@unique([userId, reason])`)
- [ ] Jeton « template offert » (Premium / Plus, 3–6 mois) — utilisable pendant l’abo → `UnlockedTemplate` `GIFT` à vie
	- proposé au download d’un template premium non débloqué
- [ ] Remboursement intégral d’un abo : reprise max sans suppression de données (`plan` → `FREE`, crédits mensuels à 0, slots offerts repris avec `maxCvs >= cvCount`, jeton annulé, grant one-shot annulé) ; partiel = rien repris
- [ ] Rappel avant échéance (email Resend) invitant à renouveler
- [ ] Portail / page « mon abonnement » (pas de Billing Portal Stripe : pas de reconduction)
- [ ] Revérifier tarifs Gemini et Browserless (unités = temps navigateur ?) avant d’ouvrir les abos
- [ ] `(?)` Historique IA persisté (si non fait en V3) — réservé éventuellement aux abonnés

### CV en ligne & QR

- [ ] Page publique **mobile-first** (`/cv/[slug]`), pas un PDF A4 sur mobile — **réservée aux abonnés** (toutes formules) ; privé par défaut (`isPublic` / `publicSlug`)
- [ ] **RGPD** : meta `noindex, nofollow` sur toute page CV publique (anti-scraping / index Google) — non négociable
- [ ] `(?)` Bonus du CV en ligne selon la formule (URL perso, QR perso, boutons appeler / LinkedIn / PDF d’origine)
- [ ] QR code (génération client) + intégration parcours
- [ ] Masquage optionnel contacts sur version en ligne `(?)`

### Clôture V4

- [ ] Checklist légal fin de version

---

## V5+ — Suite

- [x] ~~Plafond 30 req IA / mois + CRON~~ — **abandonné** : l’IA passe par les crédits (mensuels d’abo ou achetés)
- [ ] Affinage packaging abo / IA
- [ ] IA admin « insights » — **seulement si OK RGPD** `(?)`

---

## Checklist légal (chaque fin de version)

Contexte : **pas de prod publique avant fin V3**. Preprod sert à figer / faire tester (bugs → v1.1 ou V2).  
**V1–V2 (preprod)** = revue light + smoke delete. **Ouverture prod = clôture V3** = checklist complète.

- [ ] Statut / URSSAF (si monétisation active — **N/A preprod** ; obligatoire à l’ouverture prod)
- [ ] CGU à jour (relire chaque fin de version ; durcir avant prod)
- [ ] Politique de confidentialité à jour (idem)
- [ ] Mentions légales remplies (SIRET, adresse, contact, hébergeur) — **avant ouverture prod**
- [ ] Mentions cookies / traceurs si analytics branchés
- [ ] Compte Stripe pro + CB dédiée (à partir de V3 / ouverture)
- [ ] Reçus / factures Stripe
	- [ ] **Pré-prod (option 1)** : Paramètres → Informations publiques (nom commercial, adresse, email de contact) ; tester le rendu du reçu via « envoyer le reçu » sur un paiement test (pas d'envoi auto en mode test)
	- [ ] **Ouverture prod** : activer Paramètres → E-mails clients → « Paiements réussis » (reçu automatique)
	- [ ] Faire confirmer les règles de facturation (URSSAF / comptable) : note obligatoire ≥ 25 € TTC pour un particulier, sur demande en dessous, toujours pour un client pro ; cas des produits numériques
	- [ ] **Avant prod (option 2)** : `invoice_creation` sur le Checkout **au-dessus d'un seuil** (prix final, promos comprises), seuil réglable dans `/admin/billing` (`AppSetting`) ; modèle de facture Stripe avec SIRET + « TVA non applicable, art. 293 B du CGI » ; tester en pré-prod (factures générées en mode test) ; vérifier les frais Stripe Invoicing
	- [ ] Procédure facture sur demande (ou client pro) : Stripe → Factures → nouvelle facture → « marquer comme payée »
- [ ] CGV : rétractation sur service numérique + remboursement (faire valider avant ouverture prod)
	- [x] Page `/cgv` (projet versionné), cases avant chaque achat en euros vérifiées par le serveur, `/retractation` + liste `/admin/withdrawals` — 2026-12-24 (doc `billing.md`)
	- [ ] **Validation par un juriste** : CGV, texte des cases, parcours de rétractation
	- [ ] Remplir les champs « [À compléter…] » de `/cgv` (vendeur, TVA, contact, médiateur, encadré officiel des garanties)
	- [ ] Fixer les règles de remboursement d’un modèle déjà utilisé et d’un emplacement
	- [ ] E-mail de confirmation de commande avec les CGV acceptées (annoncé à l’article 5, pas encore codé)
	- [ ] Mettre les CGU (« crédits non remboursables ») et la politique de confidentialité en accord avec les CGV
	- [ ] Reprise des crédits lors d’un remboursement partiel (aujourd’hui à la main)
	- [ ] Durée de conservation des demandes de rétractation envoyées sans compte
- [ ] Parcours suppression compte toujours OK
- [x] Portraits IA : regénérés avec un compte Gmail **personnel** (pas le compte pro de l’entreprise), puis conditions de Google re-capturées — 2026-12-23
- [ ] Portraits IA : propriété / usage commercial des images générées confirmés par un juriste
- [x] Photos des profils exemples : provenance + licence + justificatif renseignés dans `photoSources.ts` (`npm run demo-photos:check` passe) — 2026-12-23

---

## Parking (après que l’app vive)

- [ ] **Tracker de candidatures** / entretiens (`jobTracker`) — objectif app long terme, **pas** V1–V3
- [ ] …

---

## Décisions validées

| Sujet | Décision |
|-------|----------|
| Header split | Variantes `HeaderSplitOne`… `HeaderSplitThree` via `sectionHeader` + `headerPlacement: "split"` (plus 1 composition hardcodée) |
| Nommage headers | Cible `Header[Placement]N` ; **pas** de rename massif `HeaderOne`…`Five` ; nouveaux = convention ; migration legacy plus tard si besoin — [`cv-layout-config.md`](./docs/cv-layout-config.md) §3 |
| Placement header | **figé par le template** (seed) — pas de sélecteur utilisateur |
| Options exclusives premium / gating | **V3** — socle livré (`premiumOptions.ts`, gating serveur) ; catalogue V2 gratuit reste sans gating |
| Quels templates sont `isPremium` | **Valencia** + **Seville** (2026-10-13) — posés au seed (`PREMIUM_SEED_TEMPLATE_NAMES`) ; prix + Price Stripe en admin, refaits après chaque re-seed |
| Onboarding stepper V2 | **In** + opt-out checkbox compte |
| Tips vs onboarding | **Complémentaires** — stepper 1ère fois ; même guide repris dans `DialogCvTips` (+ conseils) |
| Tips illustrations | **V3** — captures `public/tips/` ; structure `media` déjà en place |
| Recover CV → profil | **Socle livré V1** — smoke clôture V2 si besoin |
| Funnel sans GA | **Fait V3** — par cohorte (`getFunnelStats`), sans suivi des visites |
| App Router hybride + mini CV `/modeles/[slug]` | **Abandonné** (2026-10-07) — Pages Router + vignette PNG ; régénération images en **V3** |
| Cover letter | **API V1** |
| Historique IA en BDD | **V3 (?)** ou **V4** (abo) — session only en V1 |
| Export données (portabilité) | **V3** |
| Soft-delete compte + grâce 30 j | **V3** |
| Stats suppressions compte | **V3** — compteurs agrégés dans le temps (dashboard) ; **pas** de qui / PII |
| DnD / `TwoColumnCenter` | **V2** — 2 cols 50/50 (pas 3 zones) ; doc [`cv-layout-config.md`](./docs/cv-layout-config.md) |
| Guest / localStorage | **V3** (avec Stripe) |
| Modale re-DL &lt; 10 min | **Live** |
| Limite ~3 DL / jour / CV | **Live** (3 / 24 h) |
| Micro-achat slot CV | **Live** (€ + crédits, 2026-10-15) |
| Browserless / PDF ATS | **V3** |
| Abo + QR + page web CV | **V4** |
| Plafonds 2 crédits (free + payant) | **Réfléchir fin V3** → implémenter avec **abos V4** (stock abo distinct déjà acté ; plafond soldes à figer ; pas de code avant) |
| Plafond IA 30/mois + CRON | **Abandonné** — IA via crédits ; `PREMIUM_PLUS_IA` → `PREMIUM_PLUS` (V4) |
| Abonnements | **V4** — paiement unique 1/3/6 mois, sans reconduction, DL sans logo inclus (plafond 3/24 h), crédits mensuels distincts, cadeaux slots + jeton template (readme §4) |
| CV en ligne | **V4** — réservé aux abonnés, privé par défaut, `noindex` |
| Tracker candidatures | **Parking** (après V3) |
| RGPD min (delete + CGU) | **V1** |
| OAuth Google/GitHub + acceptation CGU | **Avant activation réelle des providers** (case actuelle = register email only) |
| SEO templates | **V1 light livré** (Pages Router) — pas de migration App Router |
| Prod publique | **Pas avant fin V3** ; preprod pour tests / bugs (corrections en **v1.1** ou au passage **V2**) |
| Légal | Checklist **fin de chaque version** ; ouverture prod = checklist **complète** à la clôture **V3** |
