# Recette avant préprod

Suivi des tests manuels page par page : d'abord **sans connexion**, puis **avec connexion**.
Tests faits en local (`npm run dev`), en 1440 px et 375 px sauf mention contraire.

Statut : ✅ OK · 🔧 à corriger · ✔️ corrigé et revérifié · ⏸️ en attente de décision · ⬜ pas testé

## Avancement

| Page | Sans connexion | Avec connexion |
|------|----------------|----------------|
| Home `/` | ✅ testée, améliorations ouvertes | ✅ testée, menu latéral à corriger (T6) |
| Modèles `/modeles` | 🔧 testée, corrections à faire | ✅ testée, même page que sans connexion |
| Fiche modèle `/modeles/[slug]` | 🔧 testée, corrections à faire ; achat non testable (F1) | 🔧 testée ; achat non testable (F1) |
| Éditeur `/cv/0` | 🔧 testé, corrections à faire ; paiement non testable (E5) | 🔧 enregistrement testé (C1) ; reste à faire |
| Connexion `/login` | 🔧 testée, corrections à faire | – |
| Inscription `/register` | ✅ testée (Google / GitHub non testés) | – |
| Mot de passe oublié / réinitialisation | 🔧 en partie : email et vrai lien non testés | – |
| CGU, CGV, confidentialité, mentions légales | 🔧 testées, textes à compléter (L1, L2) | – |
| Rétractation `/retractation` | 🔧 testée jusqu'au récapitulatif ; envoi non testé | 🔧 en partie : aucun achat à choisir |
| Téléchargement invité `/telecharger/[token]` | 🔧 liens invalides testés (I1) ; vrai lien non testable sans paiement | – |
| Page 404 | 🔧 vue sur ordinateur (T4) | – |
| Profil `/profile`, `/profile/informations` | ✅ `/profile` renvoie vers la connexion | 🔧 testé, corrections à faire ; débits et limite testés ; vrai PDF en préprod (P11) |
| Éditeur d'un CV enregistré `/cv/[id]` | ✅ renvoie vers la connexion | ✅ testé (V1 et V2 corrigés) |
| IA et import PDF | – | 🔧 en partie : import et reformulation testés, Gemini trop lent (IA1) ; relecture, lettre et comparaisons non testées |
| Admin `/admin/*` | ✅ renvoie vers la connexion | ✅ refusé à un utilisateur simple ; 🔧 testé en lecture seule, corrections à faire (A1) |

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
| M1 | ✔️ | Haute | Corrigé. Cocher un modèle après « Voir plus » garde la liste (36 cartes) et la position de la page |
| M2 | ✔️ | Haute | Corrigé avec M1 : l'aperçu interactif reste en place quand on coche un modèle |
| M3 | ✔️ | Haute | Corrigé. Mobile : toucher une vignette ouvre la fiche, les boutons ne sont actifs que visibles. Sur tablette, la case de sélection est maintenant visible sans survol (non vérifié sur une vraie tablette) |
| M4 | ✔️ | Haute | Corrigé : badge « Premium » toujours visible |
| M5 | 🔧 | Moyenne | L'astuce du panneau annonce 10 modèles maximum, la limite réelle est 12 |
| M6 | 🔧 | Moyenne | L'aperçu interactif affiche des champs vides (« Ajouter âge / naissance… », « Ajouter permis… ») |
| M7 | 🔧 | Moyenne | Pas de titre principal H1 (le titre est un H3), utile au référencement |
| M8 | 🔧 | Basse | Aperçu interactif lent : environ 20 s pour 12 modèles en dev, à remesurer sur un build de production |
| M9 | 🔧 | Basse | Mobile : trait de séparation isolé en bout de ligne dans les filtres |
| M10 | ✔️ | Haute | Corrigé : l'aperçu interactif utilise les polices du modèle (Accra : Poiret One et Open Sans), et plus aucun texte coupé sur les 12 premiers modèles, dont Austin |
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
| F2 | ✔️ | Haute | Corrigé : la fiche d'un premium annonce le déblocage nécessaire pour télécharger, son prix, ou qu'il n'est pas encore en vente. Elle n'invite plus à « exporter ». Modèle déjà débloqué : la fiche le dit et ne propose plus l'achat (testé par le code seulement) |
| F3 | 🔧 | Moyenne | « Débloquer (connexion) » mène à `/login`, qui renvoie ensuite vers l'accueil et non vers la fiche. Déduit du code, à confirmer une fois F1 réglé. Lien et retour vers la fiche ajoutés avec C3 |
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
| E1 | ✔️ | Haute | **Perte du CV** : ouvrir `/cv/0` puis recharger ou quitter la page sans reprendre le brouillon l'écrase par un CV vide. Reproduit. Selon le code, rester 10 s sur la fenêtre de choix suffit aussi. **Corrigé** : brouillon écrit seulement si le CV a été modifié |
| E2 | ✔️ | Haute | **Perte du CV** : ouvrir `/cv/0?template=…` (tous les boutons « Utiliser ») efface le brouillon existant sans prévenir. **Corrigé** : brouillon conservé, « Reprendre mon CV en cours » proposé |
| E3 | ✔️ | Haute | Nom perdu à l'affichage en passant d'un modèle à champ unique (« Votre nom ») à un modèle Prénom + Nom : vu d'Oslo vers Accra. 18 modèles sur 61 ont deux champs. Le nom revient avec l'ancien modèle. **Corrigé** : au changement de modèle, le nom affiché est recopié dans l'autre forme, dans les deux sens. Le prénom est le premier mot, sauf prénom composé déjà connu |
| E4 | ✔️ | Haute | Quitter l'éditeur par un lien du site moins de 10 s après une saisie perd cette saisie (sauvegarde différée, rien au changement de page). **Corrigé** : brouillon enregistré au changement de page |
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
| E15 | ✔️ | Haute | Corrigé, à confirmer sur un vrai PDF en préprod. Une section trop longue est coupée entre deux éléments et continue page suivante, titre affiché une seule fois (expériences, formations, projets, certifications, atouts, prix, publications, réalisations, bénévolat). Les sections en grille, compétences et tags restent entiers. Un contenu plus haut qu'une page affiche une alerte dans l'éditeur. Vérifié avec 14 expériences sur Eindhoven, Accra, Berlin et Vienna, et style d'impression sans coupe sur Eindhoven |
| E16 | ✔️ | Moyenne | Corrigé avec E15 : la première page se remplit avec les éléments qui tiennent |
| E17 | 🔧 | Moyenne | Nom coupé selon la police : « Montgomery » perd sa dernière lettre avec Cormorant Garamond sur Eindhoven |
| E18 | 🔧 | Basse | L'aperçu avant téléchargement ne montre que la première page, sans indiquer le nombre de pages |
| E19 | 🔧 | Basse | Photo : aucun bouton pour la retirer (seulement la masquer ou la remplacer), et « Annuler » ne la prend pas en compte |
| E20 | 🔧 | Basse | Boutons « Gauche / Droite » de la photo lus « [object Object] » par un lecteur d'écran |
| E21 | 🔧 | Moyenne | Réalisations : le champ « Technologie » n'accepte que des chiffres au clavier (`keyfilter="int"`, `CardAchievementOne.tsx`). Lu dans le code, à confirmer à l'écran |
| E22 | ✔️ | Haute | **Période perdue** : modifier la période d'une expérience puis enregistrer remet l'ancienne (vu le 30/12 : « févr 2019 à mars 2021 » redevient « janv 2020 à juin 2022 »). Le texte affiché n'est jamais converti en dates. D'après le code, même défaut pour l'année des études et les périodes des formations, projets, bénévolats et publications. **Corrigé** : le texte est converti en dates à l'enregistrement, dans les six sections ; texte incompris refusé avec un message ; texte effacé = champ vide |
| E23 | 🔧 | Moyenne | Fonctions IA (relecture, lettre…) : le texte envoyé contient les dates enregistrées, pas une période modifiée mais pas encore enregistrée (`flattenCvFormToText.ts`, lu dans le code) |
| E24 | ✔️ | Moyenne | Nouvel élément enregistré sans période : le mois actuel apparaît tout seul (« De déc 2026 à aujourd'hui »), car la date de début est obligatoire en base (lu dans le code). **Corrigé** : la période ou l'année reste vide après enregistrement, dans les six sections. À vérifier sur un vrai PDF : rien ne doit s'imprimer à la place |
| E25 | 🔧 | Basse | « Récupérer depuis un CV » (profil) : un élément du CV sans période arrive dans le profil avec sa date de création, car la date de début y est aussi obligatoire (lu dans le code) |

## Comptes et première connexion (2026-12-29)

Compte de test : « Camille Recette », rôle utilisateur, identifiants dans `prisma/seedDatas/seed.users.json`.

### Testé

- ✅ Inscription : email invalide, mots de passe différents ou trop courts, CGU obligatoires (aussi côté serveur), email déjà utilisé refusé par le serveur
- ✅ Après l'inscription : connecté, renvoyé vers l'éditeur, brouillon invité proposé puis repris
- ✅ Connexion, mauvais mot de passe refusé, déconnexion ; `/login` renvoie à l'accueil si déjà connecté
- ✅ Inscription et connexion en 375 px : aucun débordement
- ✅ Mot de passe oublié avec une adresse inconnue : même message que pour un vrai compte ; faux lien refusé par le serveur
- ✅ `/admin` et `/admin/users` renvoient à l'accueil pour un utilisateur simple, et l'API admin essayée répond 403
- ✅ Enregistrement d'un CV sur Accra, relu après rechargement ; au 2e CV, fenêtre « Limite de CV atteinte »
- ✅ « Remplacer ce CV » : l'ancien CV est bien remplacé, toujours un seul CV
- ⬜ Google et GitHub, email de réinitialisation et vrai lien

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| C1 | ✔️ | Haute | **CV impossible à enregistrer** sur Oslo, sans profil : « Le titre du CV est requis (nom et prénom) » alors que « Votre nom » est rempli. La validation ne lit pas ce champ unique. D'après le code, les autres modèles à champ unique sont concernés aussi (43 sur 61). Avec les données d'un profil, l'enregistrement sur Oslo fonctionne. **Corrigé** : le champ unique « Votre nom » est accepté et donne son titre au CV |
| C2 | ✔️ | Moyenne | Connexion sensible aux majuscules : `Camille.Recette@…` refusé pour un compte créé en minuscules. D'après le code, un compte créé avec des majuscules ne recevrait jamais l'email de réinitialisation. **Corrigé** : email enregistré et cherché en minuscules, à l'inscription, à la connexion et à la réinitialisation |
| C3 | ✔️ | Moyenne | Après connexion, retour à l'accueil au lieu de la page demandée (`callbackUrl` ignoré). **Corrigé** : la page demandée s'ouvre après connexion ; une adresse externe est ignorée |
| C4 | ✔️ | Moyenne | « Se souvenir de moi » : la case ne se coche pas. **Corrigé** : case cochée par défaut (session de 30 jours) ; décochée, la session finit au bout de 24 h. Google et GitHub : toujours 30 jours |
| C5 | ✔️ | Moyenne | Mot de passe oublié avec un champ vide : « Impossible d'envoyer l'email. Réessayez plus tard. » au lieu de demander l'adresse. Aucun lien de retour vers la connexion dans le formulaire. **Corrigé** : adresse vide ou invalide signalée avant l'envoi, lien « Retour à la connexion » |
| C6 | 🔧 | Basse | Connexion : « Welcome back! » et « Password » en anglais ; message d'erreur affiché deux fois, le premier chevauche le champ suivant |
| C7 | 🔧 | Basse | Aucun titre d'onglet sur `/register`, `/login` et `/profile` |
| C8 | 🔧 | Basse | Après l'enregistrement, les blocs laissés vides disparaissent : il ne reste que les titres de sections, sans champ à remplir |
| C9 | ✔️ | Haute | **Prise de contrôle d'un compte** : l'inscription ne vérifie pas l'email, et Google ou GitHub se rattachait à un compte existant en laissant son mot de passe à celui qui l'avait créé. GitHub pouvait aussi fournir une adresse non vérifiée. **Corrigé** : à la première preuve de propriété de l'email, l'ancien mot de passe, les comptes rattachés et les sessions ouvertes sont retirés ; email non vérifié par le fournisseur refusé avec un message ; une fenêtre annonce une fois le retrait du mot de passe (affichage vérifié avec un signal simulé). Le reste est vérifié par tests seulement, à essayer en préprod avec de vrais comptes Google et GitHub |

## Profil et téléchargement — avec connexion (2026-12-29)

### Testé

- ✅ Tableau de bord : soldes, emplacements, « Prochaine étape » qui évolue avec le profil et le CV, aperçu du CV
- ✅ Profil : création, une fiche dans chacune des 18 listes, 45 valeurs sur 47 relues à l'identique (voir P2 et P3)
- ✅ CV créé depuis le profil sur Oslo : nom, contacts et textes repris, puis enregistré
- ✅ « Récupérer les données du CV » : formulaire rempli, rien n'est enregistré sans validation
- ✅ Téléchargement sans crédit : bouton bloqué et refus du serveur, avec et sans logo
- ✅ Export « Mes données » : ZIP reçu. Suppression du compte : confirmation à taper, non exécutée
- ✅ Profil et tableau de bord en 375 px : aucun débordement
- ✅ Admin : 3 Minis et 3 Originals donnés à Camille, visibles dans le journal des crédits
- ✅ Échec de génération du PDF, avec et sans logo : aucun crédit débité
- ✅ Débits (PDF factice) : 1 Mini avec logo, 1 Original sans logo, activité récente à jour
- ✅ Avertissement à moins de 10 minutes : « Annuler » ne débite rien
- ✅ Limite de 3 par 24 h et par CV : 4e bloqué à l'écran et refusé par le serveur, sans débit
- ✅ Anciennes versions du PDF supprimées du stockage à chaque nouvel export
- ✅ Modèle premium non débloqué : modifiable et enregistrable, téléchargement refusé à l'écran et par le serveur (403)
- ⬜ Vrai PDF (préprod, P11), modèle premium débloqué, photo du profil, suppression d'une fiche du profil (bloquée par P2)

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| P1 | ✔️ | Haute | **Un nouveau compte ne peut rien télécharger** : 0 Mini et aucun pack en vente en local. Les Minis prévus pour le profil créé et le premier CV ne sont donnés nulle part dans le code (`grantFreeDownload` n'est jamais appelé), alors que la fenêtre invité promet des « Minis offerts ». **Corrigé** : 1 Mini au premier enregistrement du profil et 1 au premier CV enregistré, une seule fois par compte. Un compte qui avait déjà un profil ou un CV les reçoit à son prochain enregistrement |
| P2 | ✔️ | Haute | **Profil impossible à enregistrer** dès qu'on saisit l'année d'une réalisation : elle est envoyée comme du texte. Aucune autre modification ne passe tant que l'année est là. **Corrigé** : année acceptée, dans le profil et dans le CV |
| P3 | ✔️ | Haute | La description d'une expérience bénévole n'est jamais enregistrée, et le message dit « Profil enregistré ». Nom de champ erroné : `volunteering` au lieu de `volunteerings` (`ProfileVolunteering.tsx:193`). **Corrigé** : description enregistrée |
| P4 | ✔️ | Haute | Première création du profil : « Enregistrer » ne fait rien de visible, car les erreurs sont dans des champs cachés. Il faut trouver le crayon, visible seulement au survol sur ordinateur. **Corrigé** : à la première création, les champs sont ouverts ; un refus affiche un message qui nomme les champs à corriger, et le crayon est toujours visible |
| P12 | ✔️ | Haute | **CV impossible à enregistrer depuis un profil avec un diplôme sans date de fin** : message « INVALID_TIMELINE ». Le profil marque le diplôme « obtenu » par défaut dès son deuxième enregistrement, et `cvSaveService.ts:972` refuse alors l'absence de date de fin. Confirmé : sans ce statut, le même CV s'enregistre. **Corrigé** : « terminé » sans date de fin est ignoré (études, formations, projets) |
| P5 | ✔️ | Moyenne | Quitter le profil sans enregistrer perd la saisie, sans avertissement. **Corrigé** : fenêtre « Modifications non enregistrées » (quitter, ou enregistrer et quitter), et confirmation du navigateur au rechargement |
| P6 | ✔️ | Moyenne | Erreurs techniques en anglais montrées à l'utilisateur : bloc JSON pour un email invalide, « Invalid input: expected string… » pour le nom. **Corrigé** : messages en français, email signalé sous son champ ; les refus de validation et les erreurs Prisma ne s'affichent plus bruts, dans le profil comme dans l'éditeur |
| P7 | ✔️ | Moyenne | Dates du profil absentes du CV créé, jusque dans l'aperçu avant téléchargement. Elles apparaissent après l'enregistrement, mais « à aujourd'hui » est perdu. **Corrigé** : dates affichées dès la création (réglé avec IA3) ; « à aujourd'hui » conservé après enregistrement, couvert par un test |
| P8 | ✔️ | Moyenne | Aucun bouton pour supprimer un CV : la fonction existe côté serveur mais aucun écran ne l'appelle. **Corrigé** : bouton corbeille sur chaque CV du tableau de bord, avec confirmation |
| P16 | ✔️ | Haute | Deux expériences de même titre (« Développeur » dans deux entreprises) : l'enregistrement était refusé, avec seulement « Une erreur technique est survenue ». Bloquait aussi deux études sans diplôme, deux expériences sans titre et l'échange de deux titres. **Corrigé** : titre unique retiré des 15 sections du CV et du profil (migration `20261230160000_allow_duplicate_titles`, 30 index supprimés, aucune donnée modifiée). À appliquer en préprod et en prod |
| P17 | ✔️ | Haute | Réordonner des éléments déjà enregistrés, ou en ajouter un en tête, puis enregistrer le CV : refusé (numéro d'ordre unique, lignes mises à jour une par une). Dans le profil, même refus après une suppression suivie d'un ajout (numéro en double). **Corrigé** : les anciens numéros sont libérés avant l'écriture et les doublons renumérotés, dans toutes les sections du CV et du profil |
| P18 | ✔️ | Haute | Sécurité : en enregistrant son CV ou son profil avec l'identifiant d'un élément d'un autre compte, on modifiait cet élément (18 sections, missions, compétences et tags). Reproduit par des tests. **Corrigé** : enregistrement refusé, rien n'est écrit |
| P19 | ✔️ | Haute | Sécurité : tout compte connecté pouvait renommer une compétence ou un tag du catalogue commun, donc chez tous ceux qui l'affichent. **Corrigé** : chacun crée librement, un nom modifié réutilise l'entrée existante ou en crée une, seul un admin peut renommer ou supprimer |
| P20 | ✔️ | Moyenne | Compétences et tags : « Excel » et « excel » étaient deux entrées différentes. **Corrigé** : majuscules et espaces en trop ignorés, première écriture gardée pour tous, tags compris ; accents et ponctuation restent distincts. Garanti en base (migration `20261231100000_catalog_names_case_insensitive`, 3 index, aucune donnée modifiée). Aucun doublon en base locale le 31/12. **Avant la préprod et la prod** : compter les doublons, la migration échoue s'il y en a |
| P21 | ✔️ | Moyenne | Sécurité : tout compte connecté pouvait créer un modèle de CV (`cvTemplate.create`), visible aussitôt dans le catalogue public. Reproduit par un test. **Corrigé** : création réservée aux admins |
| P9 | 🔧 | Basse | Identité : « Plus de données » ne fait rien, et le titre vide affiche « Nom PRENOM » alors que l'ordre est Prénom Nom |
| P11 | ⏸️ | Avant la prod | PDF impossible en local : Browserless est configuré mais ne trouve pas l'adresse du site (`ERR_NAME_NOT_RESOLVED`). Réessayé le 29/12 avec deux nouveaux tunnels : ils sont connectés, mais leur adresse n'existe pas dans le DNS de Cloudflare. Vrai PDF et E15 à tester en préprod |
| P13 | ✔️ | Moyenne | Échec du PDF : l'utilisateur voit le message technique de Browserless en anglais. **Corrigé** : message fixe en français, qui précise qu'aucun crédit n'a été débité quand c'est le cas. Affichage vérifié avec un échec simulé |
| P14 | 🔧 | À décider avant la prod | Le PDF du CV (données personnelles) s'ouvre sans connexion pour qui a son adresse : stockage public, sans expiration visible. L'adresse contient deux identifiants longs, difficiles à deviner, mais un lien partagé ou fuité suffit |
| P15 | ✔️ | Moyenne | Limite de 3 par jour atteinte : la fenêtre affiche aussi « Plus de Minis disponibles » alors qu'il en reste, et propose d'acheter des Originals, ce qui ne débloque rien (`DialogDownloadCv.tsx:522`). **Corrigé** : à la limite du jour, seule la limite est annoncée, sans « Plus de Minis » ni proposition d'achat. Vérifié à l'écran |
| P10 | 🔧 | Basse | Textes : « Prenom », « créer un profile », « Vos SKILLS » |

## Admin `/admin/*` — lecture seule (2026-12-29)

### Testé

- ✅ Les 15 pages, les 3 vues CV et la fiche utilisateur s'affichent. Aucune erreur dans la console ni requête en échec (non relevé pour le dashboard et le journal des crédits)
- ✅ Chiffres recoupés avec les tests de Camille : 3 téléchargements (2 gratuits, 1 payant), soldes, journal des crédits
- ✅ Recherche : utilisateurs, téléchargements, CV (par email), modèles. Filtres : utilisateurs, téléchargements, modèles. Périodes : CV, journal, dashboard
- ✅ Fenêtres ouvertes puis fermées : modèle, couleur, suppression de couleur (confirmation demandée), promotion (refus si vide)
- ✅ Accès : invité renvoyé vers la connexion, Camille vers l'accueil ; API refusée (401 et 403)
- ✅ Mobile 375 px : les tableaux défilent dans leur cadre, sauf A5
- ⬜ Enregistrements réels (modèle, couleur, tarif, pack, promotion, offre, reset, désactivation), export CSV, pagination et listes vides en local (commandes, rétractations, promotions, IA, erreurs), thème sombre

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| A1 | ✔️ | Haute | **« Désactiver le compte » ne bloque pas vraiment** : `isActive` n'est vérifié qu'à la connexion par mot de passe (`server/auth.ts:43`). Une session déjà ouverte et une connexion Google ou GitHub passent, alors que l'écran promet d'empêcher « la connexion et l'usage ». Déduit du code, non exécuté. **Corrigé** : connexion refusée aussi avec Google et GitHub, session ouverte bloquée dès l'action suivante et renvoyée vers la connexion. Vérifié à l'écran pour une session ouverte ; Google et GitHub vérifiés par tests seulement, à essayer en préprod |
| A2 | ✔️ | Moyenne | Les échecs de PDF n'apparaissent pas dans « Erreurs API » : 0 erreur affichée malgré plusieurs échecs Browserless le jour même. Une panne d'export passerait inaperçue. **Corrigé** : chaque panne de génération, avec compte ou invité, est enregistrée dans « Erreurs API » (`pdf.generate`, `guest.generate`) avec son détail technique, jetons masqués. Vérifié par tests ; à voir en préprod sur une vraie panne |
| A3 | 🔧 | Moyenne | « Désactiver » et les réglages de crédits s'appliquent en un clic, sans confirmation (« Reset soft » en demande une). Crédits : constaté ; désactivation : lu dans le code |
| A4 | 🔧 | Basse | « Connectés — En ligne récemment » compte les connexions des 15 dernières minutes, pas les personnes actives : 0 affiché avec deux sessions ouvertes |
| A5 | 🔧 | Basse | Mobile 375 px : la page déborde de 23 px sur le dashboard et de 18 px sur les tarifs |
| A6 | 🔧 | Basse | Textes : « USER 'inexistant' not found » pour une fiche inconnue, « -0,00 € » dans le livre des recettes, mélange d'anglais et de français (« Fiche user », « Free DL », « Unlocks ») |

## Pages légales, rétractation, lien invité (2026-12-29)

### Testé

- ✅ CGU, CGV, confidentialité, mentions légales : affichage, titre d'onglet, liens du pied de page, aucune erreur dans la console
- ✅ Rétractation : champs obligatoires, email invalide, achat non désigné, récapitulatif, « Modifier » garde la saisie. Email prérempli une fois connecté
- ✅ 375 px : aucun débordement sur les six pages
- ⬜ Confirmation de la rétractation (crée une demande et envoie un email), choix d'un achat dans la liste, vrai lien invité (paiement fermé)

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| L1 | ⏸️ | Avant la prod | Champs « [À compléter] » : vendeur, contact, hébergeur, TVA, médiateur, garanties légales, règles de remboursement (modèle premium, emplacement). Textes marqués « à faire valider » par un juriste |
| L2 | ✔️ | Haute | Texte aligné sur le code, **à relire par un juriste**. Délai de 30 jours, export disponible, prestataires nommés, PDF, achats sans compte et rétractations. Restent « [À compléter] » : hébergeur, transferts hors UE, durées de conservation (PDF et CV des achats sans compte, rétractations sans compte, sauvegardes) |
| L3 | 🔧 | Moyenne | CGU : pas de lien vers les CGV, crédits « non remboursables sauf obligation légale » alors que les CGV détaillent la rétractation, suppression « définitive » sans parler des 30 jours |
| R1 | 🔧 | Basse | Rétractation : une date d'achat future (01/06/2027) est acceptée jusqu'au récapitulatif, et le schéma du serveur ne la refuse pas |
| I1 | 🔧 | Moyenne | Lien invité invalide : bloc JSON en anglais (jeton trop court) ou « Achat invité 'token' not found ». Aucun lien pour repartir |

## Éditeur d'un CV enregistré `/cv/[id]` (2026-12-29)

### Testé

- ✅ Chargement : 14 postes et leurs descriptions relus à l'identique
- ✅ Textes, couleur et modèle modifiés (Eindhoven vers Oslo), enregistrés puis relus après rechargement
- ✅ CV d'un autre : lecture refusée par l'API (403), 401 sans connexion. L'enregistrement vérifie aussi le propriétaire (lu dans le code)
- ✅ 375 px : aperçu adapté, aucun débordement

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| V1 | ✔️ | Haute | Quitter l'éditeur par un lien du site perd les modifications non enregistrées, sans avertissement. Connecté, il n'y a pas de brouillon ; fermer l'onglet n'avertit pas non plus (lu dans le code). **Corrigé** : fenêtre « Modifications non enregistrées » (lien, retour arrière) ; avertissement du navigateur si on ferme ou recharge |
| V2 | ✔️ | Moyenne | CV inexistant ou d'un autre compte : l'éditeur s'ouvre vide avec le guide de bienvenue, sans dire que le CV est introuvable. **Corrigé** : écran « CV introuvable » avec retour vers ses CV ; message distinct et bouton « Réessayer » si le chargement échoue |

## Home, Modèles et fiche modèle — avec connexion (2026-12-29)

- ✅ Home : les invitations à créer un compte disparaissent, menu du compte et barre latérale affichés, images chargées
- ✅ Modèles : mêmes modèles et mêmes filtres que sans connexion (Premium 11). Sélection et panneau non rejoués : cette page ne dépend pas de la connexion (lu dans le code)
- ✅ Fiches Amsterdam, Athens et Accra : aucune erreur. Pas de prix ni de déblocage sur les premium (F1, F2)
- ✅ Depuis la fiche Athens : « Utiliser ce modèle », puis « Charger mon profil », reprend les 14 postes. Au téléchargement : « Aucun tarif de déblocage configuré »
- ✅ 375 px : aucun débordement, menu mobile avec « Mon profil »
- ⬜ Achat d'un premium, code promo et affichage d'un modèle débloqué (bloqués par F1)

## IA et import PDF — avec connexion (2026-12-29)

Testé avec Camille Recette et un CV PDF fictif d'une page.

### Testé

- ✅ Import PDF : identité, résumé, 2 expériences et missions, études, langues et compétences bien lus dans la fenêtre de revue ; rien n'est modifié avant « Appliquer au CV »
- ✅ Reformulation de « À propos » : 1 Original débité, résultat conservé dans l'onglet « IA (1) », relu après rechargement sans nouveau débit
- ✅ Échec de Gemini (reformulation) : aucun débit, aucun résultat enregistré
- ✅ Refus par le serveur : solde insuffisant (Minis et Originals), Minis sur une fonction réservée aux Originals, CV d'un autre compte
- ✅ Solde insuffisant affiché avant de lancer l'IA
- ✅ Fiche métier : recherche et fiche France Travail affichées, sans débit
- ✅ Admin : import et reformulation listés dans « Admin IA », échecs listés dans « Erreurs API »
- ⬜ Relecture, lettre, comparaison à une annonce et à une fiche métier : aucun résultat généré (Gemini trop lent, solde de Camille insuffisant pour la plupart)
- ⬜ Reformulation des expériences : échec de Gemini, à refaire
- ⬜ Limite de 2 imports par 24 h : un seul import réussi, limite non atteinte à l'écran

### À corriger

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| IA1 | ✔️ | Haute | Gemini très lent et aucun délai maximum dans le code : import en près de 5 min, reformulation en 54 s, puis deux échecs au bout de 5 min. L'utilisateur reste devant « en cours… » sans pouvoir annuler. Cause de la lenteur inconnue : le serveur de Google répond en 0,1 s sans clé, aucun incident Google Cloud ouvert. À vérifier : clé, quota et modèle `gemini-3.6-flash`. **Corrigé** : délai maximum de 2 min pour l'import et de 90 s pour les autres fonctions, sans débit ni décompte ; bouton « Annuler l'import ». La lenteur de Gemini reste à expliquer (import réussi en 32 s le 30/12) |
| IA2 | ✔️ | Haute | Import : les compétences sont lues puis perdues sur Oslo. Elles vont dans la section « skill », masquée dans 58 modèles sur 61 (`mapImportDraftToCvDatas.ts`). **Corrigé** : elles vont dans la section de compétences affichée par le modèle ; elle est ajoutée si le modèle n'en affiche aucune |
| IA3 | ✔️ | Haute | Import : les périodes des expériences et l'année des études restent vides dans le CV, alors que les dates sont lues. Même oubli probable avec « Charger mon profil » (lu dans le code). **Corrigé** : période et année affichées après un import, « Charger mon profil » ou « données du profil », et conservées après enregistrement |
| IA4 | ✔️ | Haute | Reformulation appliquée puis page rechargée sans enregistrer : le CV reprend l'ancien texte et le résultat payé n'a plus de bouton « Appliquer au CV » (seulement « Fermer »). **Corrigé** : bouton « Appliquer à nouveau », sans nouveau débit |
| IA5 | 🔧 | Moyenne | Import : centres d'intérêt ignorés sans avertissement (absents du format d'import) |
| IA6 | 🔧 | Moyenne | Import : anglais « courant » et espagnol « intermédiaire » reçoivent tous deux 3 étoiles. Un niveau non reconnu devient « Intermédiaire » |
| IA7 | 🔧 | Moyenne | Messages techniques en anglais montrés à l'utilisateur : « Invalid PDF structure. » et « [GoogleGenerativeAI Error]… fetch failed » avec l'adresse de Google |
| IA8 | 🔧 | Moyenne | Fiche métier : des « \n » apparaissent dans le texte de la définition |
| IA9 | 🔧 | Basse | Fenêtres IA en tutoiement (« Choisis une action pour améliorer ton CV ») alors que le site vouvoie ; noms techniques anglais sous les sections à reformuler (« experience », « volunteering ») |
| IA10 | 🔧 | Basse | Import : la revue n'affiche ni la description des postes ni les dates des études, pourtant à vérifier avant d'appliquer |

## Transverse

| N° | Statut | Priorité | Constat |
|----|--------|----------|---------|
| T1 | ⏸️ | Avant la prod | Indexation : `SEARCH_INDEXING_ENABLED` n'est pas lisible dans le navigateur, qui remettrait `noindex` même une fois la variable activée. Sans effet tant que l'indexation reste fermée (préprod). Déduit du code, à confirmer en préprod |
| T2 | 🔧 | Moyenne | Éditeur sans connexion : `cv.allByUser` et `profile.completeMe` sont appelés sans vérifier la connexion (erreurs 401), et un `console.log` oublié affiche `undefined` (`CvEditor.tsx`) |
| T3 | ✅ | – | Éditeur mobile : fenêtre « Modèle de votre CV » mesurée de 8 à 368 px sur 375, elle n'est pas coupée |
| T6 | 🔧 | Moyenne | Barre latérale (connecté, ordinateur) : le logo « Accueil » ne mène nulle part (`href="#"`), et les icônes profil, nouveau CV et compte n'ont pas de libellé accessible (`NavBar.tsx`) |
| T5 | 🔧 | Moyenne | Aucun titre d'onglet sur l'admin, le profil, l'éditeur et la connexion : le navigateur affiche l'adresse |
| T4 | 🔧 | Moyenne | Page 404 par défaut de Next.js : texte en anglais, aucun lien de retour dans la page |
