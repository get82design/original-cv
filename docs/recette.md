# Recette avant préprod

Suivi des tests manuels page par page : d'abord **sans connexion**, puis **avec connexion**.
Tests faits en local (`npm run dev`), en 1440 px et 375 px sauf mention contraire.

Statut : ✅ OK · 🔧 à corriger · ✔️ corrigé et revérifié · ⏸️ en attente de décision · ⬜ pas testé

## Avancement

| Page | Sans connexion | Avec connexion |
|------|----------------|----------------|
| Home `/` | ✅ testée, améliorations ouvertes | ⬜ |
| Modèles `/modeles` | 🔧 testée, corrections à faire | ⬜ |
| Fiche modèle `/modeles/[slug]` | 🔧 testée, corrections à faire ; achat non testable (F1) | ⬜ |
| Éditeur `/cv/0` | 🔧 testé, corrections à faire ; paiement non testable (E5) | ⬜ |
| Connexion `/login` | ⬜ | – |
| Inscription `/register` | ⬜ | – |
| Mot de passe oublié / réinitialisation | ⬜ | – |
| CGU, CGV, confidentialité, mentions légales | ⬜ | – |
| Rétractation `/retractation` | ⬜ | ⬜ |
| Téléchargement invité `/telecharger/[token]` | ⬜ | – |
| Page 404 | 🔧 vue sur ordinateur (T4) | – |
| Profil `/profile`, `/profile/informations` | ⬜ (accès refusé attendu) | ⬜ |
| Éditeur d'un CV enregistré `/cv/[id]` | ⬜ (accès refusé attendu) | ⬜ |
| Admin `/admin/*` | ⬜ (accès refusé attendu) | ⬜ |

## Home `/` — sans connexion (2026-12-29)

### Testé

- ✅ Chargement sans erreur console ni réseau, 8 vignettes affichées
- ✅ Les pages liées depuis la home répondent en 200
- ✅ « Utiliser ce modèle » ouvre l'éditeur avec le bon modèle (essayé avec Accra)
- ✅ Mode sombre, conservé après rechargement
- ✅ Menu mobile, aucun débordement horizontal

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| H1 | ✔️ | Haute | Pas de bouton « Créer votre CV gratuitement » en haut de page sous 1024 px |
| H2 | ✔️ | Haute | Badge « Premium » visible seulement au survol |
| H3 | ✔️ | Moyenne | Sous 768 px, marge haute réduite (16 px au lieu de 32) et cadre vert visible en bas à l'arrivée |
| H4 | 🔧 | Moyenne | 41 polices préchargées dès la home |
| H5 | 🔧 | Moyenne | Catalogue complet téléchargé (61 modèles, 1,2 Mo non compressé) pour 8 vignettes |
| H6 | 🔧 | Basse | Aucun modèle « à la une » : les 8 premiers par ordre alphabétique s'affichent (réglage admin) |
| H7 | 🔧 | Basse | Moitié droite du haut de page vide sur ordinateur |
| H8 | 🔧 | Basse | Bouton clair / sombre sans libellé accessible, boutons imbriqués dans des liens |
| H9 | 🔧 | Basse | Pas d'image d'aperçu pour les réseaux sociaux (`og:image`) |

## Modèles `/modeles` — sans connexion (2026-12-29)

### Testé

- ✅ 61 modèles, 12 au départ, « Voir plus » jusqu'au dernier ; toutes les images existent
- ✅ Filtres conformes à la base : Classique 11, Moderne 10, Créatif 9, Professionnel 9, Audacieux 22 ; Gratuit 50, Premium 11 ; style + Premium combinés
- ✅ Sélection limitée à 12, message affiché au 13e, « Utiliser la sélection », « Tous les modèles », « Tout décocher »
- ✅ Panneau « Modifications » : verrouillé avec un message au-delà de 12 modèles, couleur et « Masquer » la photo appliqués aux aperçus
- ✅ Couleur choisie transmise au lien « Utiliser » (`&color=red`)
- ✅ Affichage en mode sombre
- ✅ Mobile : filtres et vignettes affichés, aucun débordement horizontal. Sélection et panneau y sont masqués par le code
- ✅ Autres réglages du panneau, mesurés sur les 12 premiers modèles : forme de la photo, sidebar (sans effet sur Austin, normal : 1 colonne), marges, espaces, afficher / masquer la photo
- ✅ Position de la photo : fonctionne sur Austin et Barcelona seulement (voir M12)
- ✅ Remises à zéro ↺ : le rendu d'origine revient et le bouton se désactive

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| M1 | 🔧 | Haute | Cocher un modèle après « Voir plus » replie la liste (36 → 12) et fait sauter la page vers le haut |
| M2 | 🔧 | Haute | Même origine que M1 : cocher un modèle annule l'aperçu interactif en cours |
| M3 | 🔧 | Haute | Mobile : les boutons « Voir » / « Utiliser » sont invisibles mais actifs. Toucher le centre d'une vignette ouvre l'éditeur au lieu de la fiche |
| M4 | 🔧 | Haute | Badge « Premium » visible seulement au survol (comme H2) |
| M5 | 🔧 | Moyenne | L'astuce du panneau annonce 10 modèles maximum, la limite réelle est 12 |
| M6 | 🔧 | Moyenne | L'aperçu interactif affiche des champs vides (« Ajouter âge / naissance… », « Ajouter permis… ») |
| M7 | 🔧 | Moyenne | Pas de titre principal H1 (le titre est un H3), utile au référencement |
| M8 | 🔧 | Basse | Aperçu interactif lent : environ 20 s pour 12 modèles en dev, à remesurer sur un build de production |
| M9 | 🔧 | Basse | Mobile : trait de séparation isolé en bout de ligne dans les filtres |
| M10 | 🔧 | Haute | L'aperçu interactif n'utilise pas les polices des modèles mais celle du système : Accra perd sa police de titre, et « Thomas » est coupé sur Austin (sans doute lié) |
| M11 | 🔧 | Moyenne | « Utiliser » ne transmet que la couleur à l'éditeur : photo, sidebar, marges et espaces réglés dans le panneau sont perdus |
| M12 | 🔧 | Basse | Photo « Gauche / Droite » sans effet sur 10 des 12 premiers modèles, sans que rien ne l'indique |

## Fiche modèle `/modeles/[slug]` — sans connexion (2026-12-29)

### Testé

- ✅ Les 61 fiches répondent en 200, avec un H1, un titre et une description propres à chaque modèle, et le bon nombre de colonnes
- ✅ Modèle gratuit (Amsterdam) et premium (Athens) : image, catégorie, texte ; badge « Premium » visible sans survol
- ✅ « Utiliser ce modèle » ouvre l'éditeur avec le bon modèle (essayé avec Accra)
- ✅ Précédent / suivant : les 61 fiches s'enchaînent dans l'ordre, boutons désactivés sur la première (Accra) et la dernière (Zurich)
- ✅ Modèle inexistant : réponse 404
- ✅ Mode sombre ; mobile sans débordement horizontal
- ⬜ Bouton « Débloquer pour … (connexion) » : jamais affiché en local (voir F1)

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| F1 | 🔧 | Avant la prod | Aucun des 11 modèles premium n'est vendable en base locale (prix absent) : pas de bouton « Débloquer ». Prix et `stripePriceId` à renseigner dans l'admin, en préprod aussi |
| F2 | 🔧 | Haute | Tant qu'un premium n'est pas vendable, la fiche n'indique ni prix ni déblocage nécessaire. Elle invite à « exporter votre CV » alors que le téléchargement est refusé sans déblocage (règle documentée) |
| F3 | 🔧 | Moyenne | « Débloquer (connexion) » mène à `/login`, qui renvoie ensuite vers l'accueil et non vers la fiche. Déduit du code, à confirmer une fois F1 réglé |
| F4 | 🔧 | Basse | Mobile (375 × 812) : le bouton « Utiliser ce modèle » est juste sous l'écran à l'arrivée |
| F5 | 🔧 | Basse | `?checkout=success` dans l'adresse suffit à afficher « Paiement reçu », même sans connexion ni achat (affichage seulement) |
| F6 | 🔧 | Basse | `/modeles/ACCRA` et `/modeles/accra` affichent la même page, sans adresse canonique (référencement) |
| F7 | 🔧 | Basse | Partage : grande carte Twitter annoncée, mais aucune image fournie (comme H9) |

## Éditeur `/cv/0` — sans connexion (2026-12-29)

### Testé

- ✅ Démarrage sans modèle : choix du modèle, 5 styles (mêmes nombres que `/modeles`), message pour un premium
- ✅ Démarrage avec `?template=` : bon modèle, couleur `&color=red` appliquée ; nom inconnu → choix du modèle
- ✅ Saisie de texte, panneau « Sélection », fenêtre âge / naissance
- ✅ Ajout d'une expérience et d'une section, suppression, déplacement d'une section à la souris
- ✅ Annuler / rétablir (boutons), `Ctrl+Z` après une suppression. La saisie de texte n'entre pas dans cet historique
- ✅ Réglages essayés sur Oslo : couleur, marges, espaces, majuscules, icônes (photo : voir E7)
- ✅ Changement de modèle (Oslo, Accra, Quito) : textes conservés, sauf le nom (E3)
- ✅ Brouillon : repris à l'identique après un rechargement, conservé en allant sur « Créer un compte »
- ✅ Menu « + » : IA et lettre de motivation refusées avec « Connexion requise », QR code annoncé « Bientôt », tips
- ✅ Import PDF refusé sans connexion, aucun appel à l'IA
- ✅ Fenêtre de téléchargement : aperçu, prix 3,99 € pour un modèle gratuit
- ✅ Mobile : saisie, panneau de réglages, fenêtres dans l'écran, aucun débordement ; mode sombre sur ordinateur
- ⬜ Paiement invité et cases de consentement : jamais affichés en local (E5)
- ✅ Photo (image de test) : cadrage, zoom, forme, côté, afficher / masquer ; fichier invalide refusé avec un message ; gardée au changement de modèle et dans le brouillon
- ✅ Polices : les 20 du menu s'appliquent ; les 16 « Police des titres » aussi (Quito), et elles sont retirées en revenant à un modèle gratuit
- ✅ Plusieurs pages : répartition sur 2 et 3 pages, déplacement d'une section vers une autre page et annulation, brouillon repris, même résultat sur mobile. La répartition attend que la section soit désélectionnée (voulu, d'après le code)
- ⬜ Déplacement au doigt ; PDF final d'un CV de plusieurs pages (paiement fermé, E5)

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| E1 | 🔧 | Haute | **Perte du CV** : ouvrir `/cv/0` puis recharger ou quitter la page sans reprendre le brouillon l'écrase par un CV vide. Reproduit. Selon le code, rester 10 s sur la fenêtre de choix suffit aussi |
| E2 | 🔧 | Haute | **Perte du CV** : ouvrir `/cv/0?template=…` (tous les boutons « Utiliser ») efface le brouillon existant sans prévenir |
| E3 | 🔧 | Haute | Nom perdu à l'affichage en passant d'un modèle à champ unique (« Votre nom ») à un modèle Prénom + Nom : vu d'Oslo vers Accra. 18 modèles sur 61 ont deux champs. Le nom revient avec l'ancien modèle |
| E4 | 🔧 | Haute | Quitter l'éditeur par un lien du site moins de 10 s après une saisie perd cette saisie (sauvegarde différée, rien au changement de page) |
| E5 | 🔧 | Avant la prod | Impression invité fermée en local, gratuit et premium : prix Stripe absents. À renseigner dans l'admin, en préprod aussi |
| E6 | 🔧 | Moyenne | « À propos » disparaît en passant à Accra, sans message. Le texte n'est pas perdu : il revient en ajoutant la section « Présentation » |
| E7 | 🔧 | Moyenne | « Afficher » la photo sans effet sur Oslo. Même en-tête, sans photo, sur Krakow, Nara, Prague et Reykjavik |
| E8 | 🔧 | Moyenne | Fiche métier sans connexion : environ 7 s de « Recherche… » puis « UNAUTHORIZED » au lieu d'un message en français |
| E9 | 🔧 | Moyenne | Fonctions réservées aux comptes proposées sans l'annoncer : import PDF (refusé après le choix du fichier), IA (« Tarif… » sans fin, refus après « Continuer »), lettre (refus après le formulaire) |
| E10 | 🔧 | Moyenne | Bouton « Récupérer les données » d'une section : ouvre « Données du profil » vide sans connexion |
| E11 | 🔧 | Moyenne | Téléchargement indisponible : « 3,99 € » au-dessus de « Indisponible pour ce modèle », ou « Tarif indisponible » en premium, sans expliquer quoi faire |
| E12 | 🔧 | Moyenne | Aucun titre d'onglet ni H1 sur la page |
| E13 | 🔧 | Basse | À 1024 px, le bouton « + » recouvre l'onglet « Modifications » qui ouvre le panneau |
| E14 | 🔧 | Basse | Textes : « Selectionner » sans accent, « Prenom » et « Nom » coupé (Eindhoven), « Language » et « Location » en anglais, tutoiement dans l'IA et vouvoiement ailleurs |
| E15 | 🔧 | Haute | Une section plus haute qu'une page n'est jamais découpée : avec 14 expériences, la fin déborde sous la page suivante (vu sur Eindhoven, Accra, Berlin et Vienna), sans alerte. Le style du PDF masque ce qui dépasse : ces lignes seraient absentes du PDF (déduit du code, à confirmer) |
| E16 | 🔧 | Moyenne | Même origine que E15 : une longue section passe entière à la page suivante et laisse la première presque vide (Eindhoven, 14 expériences) |
| E17 | 🔧 | Moyenne | Nom coupé selon la police : « Montgomery » perd sa dernière lettre avec Cormorant Garamond sur Eindhoven |
| E18 | 🔧 | Basse | L'aperçu avant téléchargement ne montre que la première page, sans indiquer le nombre de pages |
| E19 | 🔧 | Basse | Photo : aucun bouton pour la retirer (seulement la masquer ou la remplacer), et « Annuler » ne la prend pas en compte |
| E20 | 🔧 | Basse | Boutons « Gauche / Droite » de la photo lus « [object Object] » par un lecteur d'écran |

## Transverse

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| T1 | ⏸️ | Avant la prod | Indexation : `SEARCH_INDEXING_ENABLED` n'est pas lisible dans le navigateur, qui remettrait `noindex` même une fois la variable activée. Sans effet tant que l'indexation reste fermée (préprod). Déduit du code, à confirmer en préprod |
| T2 | 🔧 | Moyenne | Éditeur sans connexion : `cv.allByUser` et `profile.completeMe` sont appelés sans vérifier la connexion (erreurs 401), et un `console.log` oublié affiche `undefined` (`CvEditor.tsx`) |
| T3 | ✅ | – | Éditeur mobile : fenêtre « Modèle de votre CV » mesurée de 8 à 368 px sur 375, elle n'est pas coupée |
| T4 | 🔧 | Moyenne | Page 404 par défaut de Next.js : texte en anglais, aucun lien de retour dans la page |
