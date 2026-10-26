# Profils exemples — contenu aligné (brouillon à valider avant code)

Source : `profils_d_taill_s_cv.md` (Clara, Thomas, Sarah) + 2 nouveaux profils (Inès, Lucas).
Plan : [`profils-exemples-v3.plan.md`](./profils-exemples-v3.plan.md) · phases 0-2.

## 1. Règles d'alignement

- **Données riches partout** : chaque profil remplit **toutes** les sections que l'app sait afficher. Chaque template choisit ensuite ce qu'il active (`isActive`) et dans quel ordre ; les profils ne décident pas de la mise en page.
- **Compétences / Skills / Tags = une liste maître par profil**, rendue de 3 façons :
  - *Compétences* : noms seuls, regroupés en 2-3 groupes (pas de niveau) ;
  - *Skills* : mêmes savoir-faire **avec niveau** (`Débutant` · `Junior` · `Intermédiaire` · `Senior` · `Expert`) ;
  - *Tags* : mots-clés courts, en nuage (1 à 3 mots, sans groupe obligatoire).
  Les trois listes se recoupent volontairement à ~70 % ; Tags ajoute des mots-clés de secteur.
- **Niveaux de langue** (enum de l'app) : maternelle / C2 → `Expert` · C1 → `Senior` · B2 → `Intermédiaire` · B1 → `Junior` · A1-A2 → `Débutant`.
- **Dates** : `AAAA-MM`. Pas de `end` = poste / formation en cours. Statuts de formation : `COMPLETED`.
- **Données fictives** : nom, e-mail (`@example.com`, domaine réservé aux exemples), téléphone (plage fictive `06 39 98 xx xx`), employeurs et associations **inventés** (les fiches d'origine citaient de vraies associations ; remplacées pour ne pas suggérer un lien réel). Écoles et diplômes officiels gardés (usage courant dans les modèles).
- Nettoyages faits vs fiches d'origine : LaTeX retiré (« 2 400 m² »), « Grande enseigne », Clara alignée sur la fiche + 3e expérience ajoutée.
- **Âge** : calculé à partir du bac (≈ 18 ans à l'obtention, donc cohérent avec la chronologie diplômes → expériences), à la date de référence **octobre 2026**. Champ `age` ajouté à chaque profil ; il ne s'affiche que si le template le prévoit.
- Icônes : noms FontAwesome / Phosphor **proposés** (ex. `faRunning`) ; à valider contre le catalogue réel au moment du code.

## 2. Vue d'ensemble

| # | Persona | Âge | Métier | Séniorité | Mise en avant par défaut | Volontairement léger |
|---|---------|-----|--------|-----------|--------------------------|----------------------|
| 1 | Clara Delorme | 25 ans | Vente / expérience client | confirmée (4 ans) | chiffres, atouts, bénévolat | certifications |
| 2 | Thomas Mercier | 27 ans | Dev full-stack JS/TS | confirmé (5 ans) | projets, skills, open source | bénévolat |
| 3 | Sarah Benali | 28 ans | Architecte bas-carbone | confirmée (5 ans) | projets, prix, expertises | atouts |
| 4 | Inès Marchand | 35 ans | Infirmière coordinatrice (santé) | **senior (14 ans, 2 pages)** | expériences, formations, certifications | passions |
| 5 | Lucas Fontaine | 24 ans | Marketing digital & contenu | **junior (1 an + alternance)** | formation, projets, réalisations | expériences longues |

Couverture voulue : commerce, tech, conception, santé, créatif · junior → senior · 1 page et 2 pages.

---

## 3. Profil 1 — Clara Delorme

**Âge** : 25 ans (bac 2019 à 18 ans)

**Header** : Clara Delorme · *Conseillère de Vente Senior & Customer Experience Specialist* · clara.delorme@example.com · 06 39 98 12 34 · Paris, France

**Description** : Professionnelle du retail passionnée par la culture de marque et la psychologie du consommateur. Spécialiste de la vente conseil à forte valeur ajoutée, j'associe une excellente maîtrise des outils phygitaux (CRM, caisse mobile, e-réservation) à un sens aigu du merchandising visuel. Je recherche un poste de responsable d'équipe ou de conseillère référente dans une maison exigeante, où l'expérience client est au cœur de la stratégie.

**Philosophie** : « Vendre ne consiste pas à pousser un produit, mais à orchestrer une rencontre mémorable. Chaque personne qui franchit le seuil doit vivre une parenthèse chaleureuse, fluide et personnalisée. La fidélité ne s'exige pas, elle se mérite par l'écoute active et la sincérité du conseil. »

**Expériences**
1. Senior Sales Assistant & Référente Expérience Client · Boutique L'Élégance · Paris 8e · 2023-01 → 2025-06
   - Accueil, diagnostic des besoins et vente-conseil auprès d'une clientèle locale et internationale.
   - Suivi du cycle complet : encaissement, détaxe, retours omnicanaux, commandes click & collect.
   - Merchandising vitrine hebdomadaire selon les codes de la marque.
   - Mentorat de 4 nouveaux collaborateurs (onboarding, argumentation de vente).
   - +18 % de ventes incitatives en 2024 ; 98 % de satisfaction aux audits Client Mystère.
2. Vendeuse polyvalente & hôtesse de caisse · Retail Fast-Fashion · Lyon · 2021-09 → 2023-01
   - Gestion autonome de la caisse en périodes de soldes et de fêtes.
   - Réassort continu, étiquetage, antivol et contrôle des stocks en réserve.
   - Traitement des livraisons matinales et tenue irréprochable du magasin.
3. Conseillère de vente en alternance · Galerie des Créateurs · Lyon · 2019-09 → 2021-06
   - Conseil et vente de pièces de créateurs indépendants.
   - Mise en scène des vitrines et animation d'événements en boutique.

**Éducation** : BTS Négociation et Digitalisation de la Relation Client (NDRC) · Lycée des Métiers du Commerce · Lyon · 2019-09 → 2021-06 · mention Bien — Baccalauréat STMG, option Mercatique · Lycée général et technologique · Lyon · 2016-09 → 2019-06

**Formations** : Techniques de vente de prestige (2024, Institut du Retail de Luxe) · Cegid Retail Y2 — utilisateur avancé (2022, Retail Pro Formation) · Gestion des conflits en magasin (2023, Retail Pro Formation) — tous `COMPLETED`

**Certifications** : Sauveteur Secouriste du Travail (SST) — INRS · Cegid Retail Y2, utilisateur certifié — Cegid · TOEIC Listening & Reading 905/990 — ETS

**Prix** : Vendeuse du mois, 4 fois en 2024 (Retail) · Meilleure progression fidélité 2024 (Fidélisation client)

**Expertises** : Vente conseil — Expert · Gestion de caisse — Expert · Merchandising visuel — Senior · Fidélisation CRM — Senior · Gestion de stocks — Intermédiaire

**Langues** : Français — Expert · Anglais — Senior (C1) · Espagnol — Junior (B1)

**Passions** : Mode vintage & surcyclage (`faTshirt`) · Sociologie de la consommation (`faBook`) · Course à pied, 2 semi-marathons (`faRunning`)

**Atouts** : Empathie & écoute active (compréhension des attentes informulées) · Sang-froid (service préservé en période de rush) · Sens du détail (propreté, lumière, harmonie de l'espace) · Esprit d'équipe (partage des astuces de vente)

**En nombres** : +18 % de panier moyen (ventes croisées) · 98 % de satisfaction Client Mystère (2024) · +25 % d'adhésions fidélité en 12 mois · 0 incident de caisse non résolu en 3 ans

**Réalisations** : Refonte du parcours client phygital (2024, caisse mobile) · Charte de merchandising par micro-saisons (2024, merchandising visuel) · Protocole caisse mobile étendu à 2 autres boutiques (2025, Cegid)

**Publications** : « Guide d'accueil d'une clientèle internationale », guide interne · Boutique L'Élégance — intranet · 2024-03

**Bénévolat**
- Bénévole ateliers image & tri textile · Association Tenue de Soi · Paris · 2022-03 → en cours — ateliers de préparation aux entretiens ; sélection et ajustement de tenues professionnelles.
- Volontaire d'accueil · Épicerie solidaire du quartier · Lyon · 2020-09 → 2021-06 — accueil et distribution hebdomadaire.

**Projets**
- Refonte du parcours client phygital · Boutique L'Élégance · 2024-02 → 2024-10 · `COMPLETED` · techno : caisse mobile tablette, Cegid
  - Contexte : trafic physique −10 % au profit du web, cabines engorgées aux heures de pointe.
  - Actions : caisse mobile pour désengorger le comptoir ; réaménagement du salon d'essayage VIP ; charte de merchandising hebdomadaire.
  - Résultat : attente −35 %, achats d'accessoires +12 %, protocole repris par 2 autres boutiques.

**Réseaux** : LinkedIn · `clara-delorme-retail` · Instagram · `@clara.upcycle`

**Compétences** (groupes)
- Vente & relation client : Vente conseil B2C · Ventes croisées · Traitement des objections · Fidélisation CRM · Accueil clientèle internationale
- Retail & opérations : Merchandising visuel · Gestion de caisse · Gestion de stocks & inventaires · Click & collect · Détaxe
- Savoir-être : Écoute active · Empathie · Gestion du stress · Esprit d'équipe · Négociation

**Skills** : Cegid Retail Y2 — Expert · Vente conseil — Expert · SBAM — Expert · Méthode CAB — Senior · Merchandising visuel — Senior · Fastmag — Senior · Google Workspace — Senior · Fidélisation CRM — Senior · SAP POS — Intermédiaire · Excel — Intermédiaire

**Tags** : retail · mode · prêt-à-porter · luxe accessible · expérience client · vente omnicanale · CRM · merchandising · click & collect · formation d'équipe · clientèle internationale · fidélisation

---

## 4. Profil 2 — Thomas Mercier

**Âge** : 27 ans (bac 2017, DUT puis titre RNCP 6 en alternance)

**Header** : Thomas Mercier · *Développeur Full-Stack JavaScript & TypeScript* · thomas.mercier@example.com · 06 39 98 56 78 · Lille, France

**Description** : Développeur full-stack spécialisé React, Next.js et Node.js, j'aime livrer des produits rapides, accessibles et faciles à faire évoluer. J'ai migré un dashboard SaaS de 15 000 utilisateurs vers une architecture modulaire et divisé son temps de chargement par deux. Je vise un poste de Lead Frontend ou d'ingénieur full-stack senior dans une équipe produit à fort impact (CDI ou freelance, télétravail ou hybride Paris/Lille).

**Philosophie** : « Un bon code n'est pas seulement un code qui compile : c'est un code lisible, facilement testable et pensé pour évoluer sans douleur. L'élégance technique doit toujours servir l'accessibilité et la rapidité d'usage pour l'utilisateur final. »

**Expériences**
1. Développeur Full-Stack · TechScale Studio · Paris (hybride) · 2023-02 → 2025-06
   - Développement de fonctionnalités de bout en bout : front interactif, logique métier, schémas de base de données.
   - Revues de code quotidiennes, documentation technique, mentorat de profils juniors.
   - Mise en conformité WCAG 2.1 AA de toute la plateforme.
   - Pipeline CI/CD GitHub Actions avec audits Lighthouse systématiques.
2. Développeur Frontend Junior · WebCraft Agency · Lille · 2021-09 → 2023-01
   - Intégration responsive de 14 sites vitrines et e-commerce (Shopify, WordPress headless, React).
   - Connexion d'API tierces (Stripe, Algolia, Sendgrid).
3. Développeur web en alternance · Agence Pixel Nord · Lille · 2020-09 → 2021-08
   - Maquettes → intégration HTML/CSS/JS, correction d'anomalies, tests multi-navigateurs.

**Éducation** : Titre RNCP niveau 6 Concepteur Développeur d'Applications · Campus Numérique Lille · 2020-09 → 2021-08 — DUT Informatique · IUT des Hauts-de-France · Lille · 2017-09 → 2019-06

**Formations** : Next.js avancé & performance web (2024, Académie du Web) · Accessibilité numérique WCAG 2.1 / RGAA (2023, Académie du Web) · Domain-Driven Design, fondamentaux (2024, Atelier Architecte Logiciel) — `COMPLETED`

**Certifications** : AWS Certified Developer – Associate — Amazon Web Services · Professional Scrum Master I — Scrum.org · Playwright — parcours de certification interne TechScale

**Prix** : 2e place Hackathon Lille Tech 2022 (Hackathon) · Prix du public, Open Source Challenge Hauts-de-France 2023 (Open source)

**Expertises** : React — Expert · TypeScript — Expert · Next.js — Senior · Node.js — Senior · PostgreSQL — Intermédiaire · AWS — Intermédiaire

**Langues** : Français — Expert · Anglais — Senior (C1, documentation et réunions) · Japonais — Débutant (A2)

**Passions** : Jeux rétro, pixel art & PICO-8 (`faGamepad`) · Jeux de société de stratégie (`faChess`) · Vélo, longues sorties (`faBicycle`)

**Atouts** : Esprit d'analyse & rigueur (résolution méthodique, sans précipitation) · Pédagogie (vulgariser auprès du design et du produit) · Veille proactive (expérimentation raisonnée) · Fiabilité (livraisons tenues)

**En nombres** : −42 % de LCP après refonte Next.js (SSR) · 99,8 % d'uptime sur les API REST / GraphQL · 85 % de couverture de tests sur les modules critiques · 1 500+ utilisateurs actifs de son extension Chrome open source

**Réalisations** : Extension Chrome « PerfLens » d'analyse de performance (2023, TypeScript · API Chrome) · Design system interne React + Storybook (2024, React · Storybook) · Migration du monolithe vers des modules (2024, React 18 · TypeScript)

**Publications** : « Réduire de 42 % le LCP d'une app Next.js » · blog personnel · 2024-05 · `https://thomas-mercier.example/blog/lcp-nextjs` — « Tester ses composants sans douleur », conférence · Meetup React Lille · 2024-11

**Bénévolat**
- Mentor bénévole en développement web · Les Ateliers du Code · Lille · 2022-02 → en cours — accompagnement hebdomadaire de personnes en reconversion (HTML, CSS, JavaScript).
- Traducteur de documentation open source · communauté francophone · 2021-06 → en cours — traduction et relecture de guides officiels.

**Projets**
- Refonte du dashboard analytique SaaS · TechScale · 2024-01 → 2024-09 · `COMPLETED` · techno : React 18, TypeScript, Tailwind, React Query, WebSockets
  - Contexte : monolithe vieillissant, latences sur les graphiques en direct pour 15 000 utilisateurs.
  - Actions : migration progressive vers une architecture modulaire ; WebSockets et requêtes paginées ; CI/CD avec audits Lighthouse.
  - Résultat : mémoire client ÷ 2, temps de build −60 %, tickets d'affichage −70 %.
- PerfLens, extension Chrome open source · projet perso · 2022-10 → en cours · techno : TypeScript, API Chrome
  - Mesure des Core Web Vitals sur n'importe quelle page, export CSV.
  - 1 500+ utilisateurs actifs ; 12 contributeurs externes.

**Réseaux** : GitHub · `tmercier-dev` · LinkedIn · `thomas-mercier-dev` · Site · `thomas-mercier.example`

**Compétences** (groupes)
- Frontend : Interfaces React · Rendu serveur (SSR) · Accessibilité WCAG · Performance web · Design system
- Backend & données : API REST / GraphQL · Modélisation de données · Temps réel · Cache & files de messages
- Qualité & delivery : Tests automatisés · CI/CD · Revue de code · Documentation technique · Méthodes agiles

**Skills** : TypeScript — Expert · React — Expert · Next.js — Senior · Node.js — Senior · Tailwind CSS — Senior · Git / GitHub — Senior · Jest / Playwright — Senior · PostgreSQL — Intermédiaire · Prisma — Intermédiaire · Docker — Intermédiaire · AWS (S3, CloudFront) — Intermédiaire · GraphQL — Intermédiaire

**Tags** : React · Next.js · TypeScript · Node.js · Tailwind · PostgreSQL · GraphQL · Docker · CI/CD · TDD · Accessibilité · Performance web · Open source · Agile

---

## 5. Profil 3 — Sarah Benali

**Âge** : 28 ans (bac 2016, Licence → DE Architecte → HMONP en 2024)

**Header** : Sarah Benali · *Architecte DE-HMONP — Construction bas-carbone* · sarah.benali@example.com · 06 39 98 23 45 · Paris, France

**Description** : Architecte spécialisée en réhabilitation énergétique et matériaux biosourcés, j'accompagne les projets de l'esquisse à la réception avec une approche bas-carbone et patrimoniale. Je maîtrise le BIM sous Revit et la réglementation RE2020. Je recherche un poste de cheffe de projet en agence d'architecture ou d'ingénierie engagée dans la transition écologique (Auvergne-Rhône-Alpes ou Île-de-France).

**Philosophie** : « Bâtir durablement, ce n'est pas rajouter une couche de technologie verte sur un modèle obsolète ; c'est d'abord respecter l'esprit du lieu, réemployer l'existant avec humilité et choisir des matières premières saines qui respirent avec leurs occupants. L'architecture de demain est celle qui soigne son impact. »

**Expériences**
1. Architecte chargée de projet · Atelier A+D Architecture · Paris · 2022-09 → 2025-06
   - Suivi des dossiers de l'esquisse (ESQ) au DCE.
   - Coordination inter-corps d'état avec bureaux de contrôle et artisans.
   - Rédaction des CCTP et montage des permis de construire.
   - Supervision de chantier de la phase PRO à la réception.
2. Assistante architecte (contrat de professionnalisation) · Agence Urbain & Associés · Nantes · 2020-09 → 2022-08
   - Pièces graphiques réglementaires : coupes, façades, détails constructifs.
   - Images de synthèse pour les jurys de concours publics.
3. Stagiaire architecte · Studio Arc-en-Ville · Nantes · 2019-02 → 2019-07
   - Relevés de bâti, maquettes, participation aux phases esquisse.

**Éducation** : HMONP (habilitation à la maîtrise d'œuvre en nom propre) · École d'Architecture de Paris · 2023-09 → 2024-06 — Diplôme d'État d'Architecte, grade Master · École d'Architecture de Paris · 2019-09 → 2022-06 — Licence en architecture · École d'Architecture de Nantes · 2016-09 → 2019-06

**Formations** : BIM manager, niveau 2 (2023, Institut du Numérique du Bâtiment) · Construction paille & chanvre-chaux (2022, Réseau Construire Sain) · RE2020 pour la maîtrise d'œuvre (2023, Institut du Numérique du Bâtiment) — `COMPLETED`

**Certifications** : Autodesk Certified Professional — Revit · Attestation référent RE2020 — Institut du Numérique du Bâtiment · Accessibilité PMR — formation agréée

**Prix** : 1er Prix Jeune Espoir, Concours d'Architecture Régionale Durable 2023 (Architecture durable) · Mention spéciale, Concours Étudiant Habitat Bas-Carbone 2021 (Habitat)

**Expertises** : Réhabilitation énergétique — Expert · BIM / Revit — Expert · Matériaux biosourcés — Senior · Rédaction de CCTP — Senior · Réglementation ERP / PMR — Senior · Rendu 3D — Intermédiaire

**Langues** : Français — Expert · Anglais — Senior (C1) · Italien — Intermédiaire (B2)

**Passions** : Photographie argentique d'architecture brutaliste (`faCamera`) · Ébénisterie, mobilier en bois de récupération (`faHammer`) · Randonnée alpine (`faMountain`)

**Atouts** : Diplomatie & négociation (arbitrer budget, technique et esthétique) · Vision spatiale (transformer les contraintes de site en volumes) · Rigueur réglementaire (incendie, ERP, PMR) · Écoute du lieu

**En nombres** : 100 % de conformité RE2020 anticipée sur 3 chantiers · 45 logements livrés en structure mixte bois-béton · −30 % d'empreinte carbone (ACV du projet pilote) · 2 400 m² de friche reconvertie

**Réalisations** : Résidence de 45 logements bois-béton, livrée dans les délais (2024, structure mixte) · Projet pilote ACV à −30 % de carbone (2023, Pleïades) · Pôle culturel & tiers-lieu dans une ancienne filature (2024, Revit)

**Publications** : « Réemployer une charpente métallique : retour sur une filature » · revue *Bâtir Sobre* · 2024-04 — « Réhabiliter en biosourcé » · conférence Rencontres du Bas-Carbone, Lyon · 2024-10

**Bénévolat**
- Membre active · Collectif Réemploi Atelier · Paris · 2021-09 → en cours — sensibilisation des écoles d'architecture ; chantiers participatifs d'abris d'urgence en matériaux de récupération.
- Médiatrice patrimoine · Journées du patrimoine (association locale) · Nantes · 2019-09 → 2020-09 — visites pour groupes scolaires sur l'évolution urbaine.

**Projets**
- Reconversion d'une filature en pôle culturel & tiers-lieu · Atelier A+D · Île-de-France · 2023-03 → 2024-12 · `COMPLETED` · techno : Revit (BIM 2), chanvre-chaux, paille comprimée
  - Contexte : friche protégée de 2 400 m², fortes déperditions thermiques, contraintes patrimoniales.
  - Actions : diagnostic du bâti ; maquette numérique partagée avec les BET ; isolation biosourcée ; suivi de chantier PRO → réception.
  - Résultat : 400 t de béton neuf évitées, besoins de chauffage ÷ 3, label Bâtiment Durable Francilien niveau Or.
- Résidence de 45 logements bois-béton · Atelier A+D · 2022-10 → 2024-06 · `COMPLETED` · techno : structure mixte, RE2020
  - Coordination de 9 lots et suivi du calendrier.
  - Livrée sans retard, 100 % conforme RE2020 anticipée.

**Réseaux** : LinkedIn · `sarah-benali-architecte` · Behance · `sbenali-archi` · Instagram · `@sarah.argentique`

**Compétences** (groupes)
- Conception & projet : Esquisse → DCE · Réhabilitation énergétique · Conception bas-carbone · Rédaction de CCTP · Permis de construire
- Technique & réglementaire : Maquette BIM · Réglementation RE2020 · Sécurité incendie ERP · Accessibilité PMR · Analyse de cycle de vie
- Pilotage : Coordination inter-corps d'état · Suivi de chantier · Négociation · Présentation aux jurys

**Skills** : Revit (BIM) — Expert · AutoCAD — Expert · SketchUp Pro — Senior · Rhinoceros 3D — Intermédiaire · Enscape / Twinmotion — Senior · V-Ray — Intermédiaire · Adobe InDesign — Senior · Photoshop / Illustrator — Senior · Pleïades (ACV) — Intermédiaire · RE2020 — Senior

**Tags** : architecture · bas-carbone · réhabilitation · biosourcé · réemploi · BIM · RE2020 · patrimoine · ERP · PMR · ACV · chanvre-chaux · bois-béton · tiers-lieu

---

## 6. Profil 4 — Inès Marchand *(nouveau — santé, senior, 2 pages)*

**Âge** : 35 ans (bac 2009, DE infirmière 2012, 14 ans de métier)

**Header** : Inès Marchand · *Infirmière Coordinatrice (IDEC) — Gériatrie & soins palliatifs* · ines.marchand@example.com · 06 39 98 34 56 · Bordeaux, France

**Description** : Infirmière diplômée d'État depuis 14 ans, dont 5 comme coordinatrice d'une équipe de 22 soignants en EHPAD. Spécialiste de l'accompagnement du grand âge, de la prévention des risques et des soins palliatifs, je place la bientraitance et la qualité du dialogue avec les familles au cœur de mes pratiques. Je souhaite évoluer vers un poste de cadre de santé ou de coordinatrice de plusieurs structures.

**Philosophie** : « Soigner, c'est d'abord reconnaître la personne derrière la fragilité. Un geste technique réussi ne vaut que s'il est accompagné d'une parole, d'un regard, d'un temps pris. La qualité des soins se mesure à la dignité qu'ils préservent. »

**Expériences**
1. Infirmière coordinatrice (IDEC) · Résidence Les Tilleuls (EHPAD, 80 lits) · Bordeaux · 2021-03 → en cours
   - Encadrement de 22 soignants (infirmiers, aides-soignants, AMP) et élaboration des plannings.
   - Coordination des projets de soins personnalisés avec médecins, familles et résidents.
   - Pilotage de la qualité : protocoles, indicateurs, gestion des événements indésirables.
   - Déploiement du dossier de soins informatisé et formation des équipes.
   - −35 % de chutes en 2 ans ; 94 % de satisfaction des familles.
2. Infirmière en service de gériatrie · Centre Hospitalier Aquitaine Sud · Bordeaux · 2016-01 → 2021-02
   - Soins techniques, surveillance clinique, soins de plaies complexes.
   - Référente soins palliatifs du service ; accompagnement de fin de vie.
   - Tutrice de stagiaires infirmiers (IFSI) et de nouveaux arrivants.
3. Infirmière en médecine polyvalente · Clinique Saint-Michel · Mérignac · 2013-09 → 2015-12
   - Prise en charge de patients en pluripathologie, éducation thérapeutique.
   - Gestion des urgences relatives et astreintes de nuit.
4. Infirmière remplaçante · Intérim santé Sud-Ouest · Gironde · 2012-09 → 2013-08
   - Missions courtes en EHPAD, cliniques et domicile ; adaptation rapide à chaque équipe.

**Éducation** : Diplôme d'État d'Infirmier · Institut de Formation en Soins Infirmiers · Bordeaux · 2009-09 → 2012-07 — Baccalauréat ST2S · Lycée général et technologique · Bordeaux · 2006-09 → 2009-06

**Formations** : DU Soins palliatifs (2019, Faculté de Médecine de Bordeaux) · Management d'équipe soignante (2021, Institut de Formation en Santé) · Prévention des chutes de la personne âgée (2022, Institut de Formation en Santé) · Troubles neurocognitifs & accompagnement (2023, Institut de Formation en Santé) — `COMPLETED`

**Certifications** : AFGSU niveau 2 (actualisée 2024) — Centre d'enseignement des soins d'urgence · Praticienne Humanitude, niveau 1 — organisme de formation agréé · Référente douleur — attestation CLUD

**Prix** : Prix de la Bientraitance 2023 — Réseau Gériatrie Sud-Ouest (Santé) · Reconnaissance de l'équipe, Trophées de l'innovation en EHPAD 2024 (Gériatrie)

**Expertises** : Soins gériatriques — Expert · Soins palliatifs — Senior · Coordination d'équipe — Senior · Gestion des risques & qualité — Senior · Dossier de soins informatisé — Senior · Soins de plaies — Intermédiaire

**Langues** : Français — Expert · Anglais — Intermédiaire (B2) · Espagnol — Junior (B1, accueil de familles)

**Passions** : Jardinage (`faLeaf`) · Natation (`faSwimmer`) · Lecture, romans et essais (`faBookOpen`) · Cuisine du marché (`faUtensils`)

**Atouts** : Bienveillance (présence calme et rassurante) · Rigueur (traçabilité, protocoles, double vérification) · Leadership (équipe stable, turn-over faible) · Résistance au stress (urgences, nuits, situations de fin de vie)

**En nombres** : 22 soignants encadrés · 80 résidents coordonnés · −35 % de chutes en 2 ans · 94 % de satisfaction des familles

**Réalisations** : Protocole de prévention des chutes (2022, évaluation multifactorielle) · Déploiement du dossier de soins informatisé (2023, formation de 22 soignants) · Ouverture d'une unité Alzheimer de 14 places (2024, projet de soins)

**Publications** : « Prévention des chutes en EHPAD : retour de 24 mois », poster · Congrès régional de gériatrie · 2023-10

**Bénévolat**
- Bénévole d'accompagnement de fin de vie · Association Présence & Écoute · Bordeaux · 2018-05 → en cours — veilles et écoute des proches, 2 soirs par mois.
- Formatrice bénévole aux gestes qui sauvent · Mairie de quartier · Bordeaux · 2022-01 → en cours — initiations ouvertes au public (4 sessions par an).

**Projets**
- Unité Alzheimer de 14 places · Résidence Les Tilleuls · 2023-06 → 2024-09 · `COMPLETED` · techno : projet de soins personnalisé, Humanitude
  - Contexte : demande croissante de places adaptées aux troubles neurocognitifs.
  - Actions : cahier des charges, recrutement et formation de l'équipe dédiée, aménagement sécurisé, partenariat avec la famille.
  - Résultat : ouverture dans les délais, 100 % des places occupées en 3 mois.
- Plan de prévention des chutes · Résidence Les Tilleuls · 2022-01 → 2022-12 · `COMPLETED`
  - Évaluation multifactorielle, ateliers d'équilibre, révision des aménagements.
  - Chutes −35 % en 24 mois.

**Réseaux** : LinkedIn · `ines-marchand-idec`

**Compétences** (groupes)
- Soins & clinique : Soins gériatriques · Soins palliatifs · Soins de plaies · Prise en charge de la douleur · Troubles neurocognitifs
- Coordination & qualité : Encadrement d'équipe · Planning & organisation · Gestion des événements indésirables · Projet de soins personnalisé · Relation avec les familles
- Savoir-être : Bienveillance · Rigueur · Leadership · Gestion du stress · Communication

**Skills** : Évaluation gériatrique (AGGIR, MMS) — Expert · Soins palliatifs — Senior · Soins de plaies — Intermédiaire · Gestion de la douleur — Senior · Encadrement d'équipe — Senior · Dossier de soins informatisé — Senior · Gestion des risques — Senior · Planning (outil de gestion) — Intermédiaire · Pack Office — Intermédiaire · Humanitude — Junior

**Tags** : gériatrie · EHPAD · soins palliatifs · coordination · management d'équipe · qualité des soins · bientraitance · Alzheimer · prévention des chutes · AFGSU · douleur · familles

---

## 7. Profil 5 — Lucas Fontaine *(nouveau — créatif, junior)*

**Âge** : 24 ans (bac 2020, Master 2025)

**Header** : Lucas Fontaine · *Chargé de Marketing Digital & Création de Contenu* · lucas.fontaine@example.com · 06 39 98 45 67 · Toulouse, France

**Description** : Jeune professionnel du marketing digital, formé en alternance, je conçois des contenus sociaux, vidéo et e-mail qui font grandir des communautés locales. En 2 ans d'alternance puis 1 an en agence, j'ai multiplié par 2,2 l'audience Instagram d'une coopérative et lancé une newsletter lue par 38 % de ses abonnés. Je souhaite rejoindre une équipe marketing où je pourrai gagner en responsabilités sur la stratégie de contenu.

**Philosophie** : « Une bonne idée ne suffit pas : elle doit être racontée dans le bon format, au bon moment, à la bonne personne. Je crois aux marques qui parlent comme des humains, testent vite et mesurent tout. »

**Expériences**
1. Chargé de marketing digital · Studio Pimento (agence de communication) · Toulouse · 2025-09 → en cours
   - Gestion des réseaux sociaux de 5 clients locaux (food, artisanat, culture).
   - Création de contenus (visuels, Reels, vidéos courtes) et calendrier éditorial.
   - Suivi des performances (GA4, Meta Business Suite) et reportings mensuels.
   - Rédaction web optimisée SEO pour les sites clients.
2. Chargé de communication digitale (alternance) · Coopérative Les Jardins du Sud · Toulouse · 2023-09 → 2025-08
   - Animation Instagram, Facebook et TikTok ; +120 % d'abonnés en 12 mois.
   - Lancement et rédaction d'une newsletter mensuelle (38 % d'ouverture).
   - Production d'une série vidéo de 12 épisodes sur les producteurs.
3. Assistant marketing (stage) · Kiwi Mobility (start-up) · Toulouse · 2023-04 → 2023-08
   - Veille concurrentielle, benchmark de 15 acteurs, A/B tests d'objets d'e-mails.
4. Équipier polyvalent / serveur (job étudiant) · Café des Arts · Toulouse · 2020-09 → 2023-03
   - Accueil client, service en rush, gestion de la caisse ; autonomie et sens du service.

**Éducation** : Master Marketing & Communication Digitale (alternance) · École Supérieure de Marketing Digital · Toulouse · 2023-09 → 2025-06 — BUT Techniques de Commercialisation · Institut Universitaire de Technologie · Toulouse · 2020-09 → 2023-06 — Baccalauréat général, spécialités SES et mathématiques · Lycée de Toulouse · 2017-09 → 2020-06

**Formations** : Google Analytics 4 — niveau avancé (2024, Académie Digitale) · Montage vidéo avec Premiere Pro (2023, Académie Digitale) · Rédaction web & SEO (2024, Académie Digitale) — `COMPLETED`

**Certifications** : Google Analytics Certification — Google · HubSpot Content Marketing — HubSpot Academy · Meta Certified Digital Marketing Associate — Meta

**Prix** : 1er prix, Concours de campagne étudiante 2024 — réseau Com'Étudiant (Communication) · Finaliste, Trophées du Marketing Étudiant 2023 (Marketing)

**Expertises** : Réseaux sociaux — Senior · Création de contenu — Senior · Rédaction web / SEO — Intermédiaire · Analytics — Intermédiaire · Email marketing — Intermédiaire · Montage vidéo — Intermédiaire

**Langues** : Français — Expert · Anglais — Intermédiaire (B2) · Espagnol — Junior (B1)

**Passions** : Photo & vidéo de rue (`faCamera`) · Podcasts culture et média (`faHeadphones`) · Basket (`faBasketballBall`) · Voyage sac à dos (`faPlane`)

**Atouts** : Créativité (idées de format, ton de marque) · Curiosité (veille des tendances, test rapide) · Adaptabilité (plusieurs clients, plusieurs univers) · Sens du collectif (travail avec design, commercial, direction)

**En nombres** : +120 % d'abonnés Instagram en 12 mois · 4,8 % de taux d'engagement moyen · +35 % de trafic organique en 6 mois · 38 % d'ouverture de la newsletter

**Réalisations** : Série vidéo « Au cœur du champ », 12 épisodes (2024, Premiere Pro) · Refonte de la newsletter mensuelle (2024, Mailchimp) · Campagne de lancement d'un magasin de producteurs (2025, Meta Ads · Canva)

**Publications** : « Les 5 erreurs du community management local » · blog *Le Fil Marketing* · 2025-03 · `https://lucas-fontaine.example/blog/cm-local`

**Bénévolat**
- Responsable communication · association étudiante Toulouse Solidaire · Toulouse · 2021-09 → 2023-06 — affiches, réseaux sociaux, 3 événements de collecte.
- Bénévole de collecte alimentaire · Banque alimentaire locale · Toulouse · 2022-11 → en cours — 2 collectes par an.

**Projets**
- Lancement d'un magasin de producteurs · Coopérative Les Jardins du Sud · 2024-09 → 2025-02 · `COMPLETED` · techno : Meta Ads, Canva, Mailchimp
  - Contexte : ouverture d'un point de vente collectif, aucune notoriété locale.
  - Actions : teasing sur 6 semaines, partenariats avec 8 producteurs, événement d'ouverture relayé en vidéo.
  - Résultat : 1 200 visiteurs le premier week-end, 3 articles de presse locale.
- Portfolio et site personnel · projet perso · 2025-05 → 2025-07 · `COMPLETED` · techno : Webflow, Figma
  - Conception, rédaction et mise en ligne de 6 études de cas.

**Réseaux** : LinkedIn · `lucas-fontaine-digital` · Instagram · `@lucas.cadre` · TikTok · `@lucas.contenu`

**Compétences** (groupes)
- Contenu & social media : Stratégie éditoriale · Community management · Création de visuels · Vidéo courte · Newsletter
- Performance & analyse : Analytics (GA4) · SEO / rédaction web · Publicité sociale · A/B tests · Reporting
- Savoir-être : Créativité · Curiosité · Adaptabilité · Travail en équipe

**Skills** : Meta Business Suite — Senior · Canva — Senior · CapCut — Senior · Premiere Pro — Intermédiaire · Figma — Intermédiaire · Google Analytics 4 — Intermédiaire · Mailchimp — Intermédiaire · WordPress — Intermédiaire · SEMrush — Junior · Webflow — Junior

**Tags** : marketing digital · réseaux sociaux · content marketing · SEO · newsletter · vidéo courte · community management · Instagram · TikTok · GA4 · storytelling · marque locale

---

## 8. Décisions validées (2026-10-24)

1. 5 profils retenus : Clara, Thomas, Sarah, **Inès** (santé), **Lucas** (marketing junior).
2. Employeurs et associations : **fictifs**.
3. Écoles : **noms génériques** mais parlants (ex. « École d'Architecture de Paris », « Institut de Formation en Soins Infirmiers · Bordeaux ») ; diplômes officiels gardés. Les organismes de certification (AWS, Google, Scrum.org…) restent réels : ils portent la valeur du CV.
4. 3-4 missions par expérience : suffisant.
5. URL de publications en `.example` : gardées (le schéma `publication.url` est un `z.string()` libre).

Suite : phase 1 (structure TypeScript `DemoProfile` + tests), puis mapping profil → modules par template.
