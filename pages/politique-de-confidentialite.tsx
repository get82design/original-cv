import Link from "next/link";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { ACCOUNT_GRACE_DAYS } from "@/services/user/deleteAccount.constants";

const linkClass = "text-primary hover:underline dark:text-primary-dark";

export default function PolitiqueConfidentialitePage() {
	return (
		<LegalPageShell
			title="Politique de confidentialité"
			description="Comment OriginalCV collecte, utilise et protège vos données personnelles (RGPD)."
			versionNote="Dernière mise à jour : décembre 2026 — projet, à faire valider par un juriste."
		>
			<section className="flex flex-col gap-2">
				<h2>1. Responsable du traitement</h2>
				<p>
					Le responsable du traitement est l’éditeur d’OriginalCV, dont les coordonnées figurent
					dans les{" "}
					<Link href="/mentions-legales" className={linkClass}>
						mentions légales
					</Link>
					.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>2. Données collectées</h2>
				<ul>
					<li>
						Compte : email, nom (optionnel), mot de passe hashé, rôle / plan. Si vous vous connectez
						avec Google ou GitHub : l’email, le nom et l’image de profil transmis par ce service.
					</li>
					<li>Profil et CV : informations professionnelles que vous saisissez ou importez.</li>
					<li>
						Photo (facultative) : l’image que vous ajoutez à votre CV est enregistrée avec celui-ci
						pour l’afficher et l’exporter.
					</li>
					<li>
						Fichiers : les aperçus de vos CV et le dernier PDF généré pour chacun sont stockés pour
						que vous puissiez les retrouver.
					</li>
					<li>
						Résultats IA : les textes produits par l’IA pour vos CV sont conservés pour que vous
						puissiez les relire.
					</li>
					<li>
						Achats : produit, montant, date, remboursement éventuel et accord donné aux CGV. Le
						paiement est saisi chez Stripe : nous ne recevons jamais votre numéro de carte.
					</li>
					<li>
						Achat d’un PDF sans compte : l’email saisi au paiement et une copie de votre CV, photo
						comprise, enregistrée à l’ouverture du paiement pour fabriquer le PDF.
					</li>
					<li>
						Rétractation : prénom, nom, email, achat concerné, date et référence déclarés dans le
						formulaire.
					</li>
					<li>
						Usage : événements techniques (téléchargements, actions IA, erreurs) pour quotas,
						facturation crédits et amélioration du service.
					</li>
					<li>
						Origine de l’inscription : à la création du compte, nous enregistrons la source qui vous
						a amené (paramètres de lien de campagne ou site d’origine) pour mesurer l’efficacité de
						nos actions de communication. Rien n’est stocké dans votre navigateur pour cela.
					</li>
					<li>Session : cookies / jetons nécessaires à l’authentification.</li>
					<li>
						Adresse IP : utilisée en mémoire, le temps de limiter les envois répétés (paiement sans
						compte, rétractation). Nous ne l’enregistrons pas dans notre base.
					</li>
					<li>
						Fiche métier : l’intitulé saisi (et le code ROME associé) est envoyé à l’API France
						Travail pour rechercher une fiche. Le contenu du CV n’est pas transmis à France Travail.
					</li>
					<li>
						Fonctions IA (import d’un CV, relecture, reformulation, lettre de motivation,
						comparaison à une annonce ou à une fiche métier) : le contenu concerné est envoyé au
						fournisseur d’IA, seulement quand vous lancez l’action.
					</li>
				</ul>
			</section>
			<section className="flex flex-col gap-2">
				<h2>3. Finalités et bases légales</h2>
				<ul>
					<li>Fourniture du service (exécution du contrat) ;</li>
					<li>Sécurité, prévention des abus et quotas (intérêt légitime / contrat) ;</li>
					<li>
						Paiements, remboursements et demandes de rétractation (contrat / obligation légale) ;
					</li>
					<li>Comptabilité et autres obligations légales.</li>
				</ul>
				<p>Nous ne revendons pas vos données personnelles à des tiers à des fins publicitaires.</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>4. Sous-traitants / hébergement</h2>
				<p>Nous faisons appel à ces prestataires, chacun pour ce qui le concerne :</p>
				<ul>
					<li>Hébergement du site et de la base de données : [À compléter].</li>
					<li>
						Cloudflare (R2) : stockage des aperçus et des PDF. Toute personne qui possède l’adresse
						exacte d’un de ces fichiers peut l’ouvrir : ne la partagez qu’avec des personnes de
						confiance.
					</li>
					<li>Browserless : fabrication des PDF, à partir du contenu de votre CV.</li>
					<li>Google (Gemini) : fonctions IA, à partir du contenu que vous soumettez.</li>
					<li>
						Stripe : paiements et remboursements. Votre email lui est transmis au premier achat fait
						avec un compte ; sans compte, vous le saisissez sur sa page de paiement.
					</li>
					<li>
						Resend : envoi des emails (mot de passe oublié, lien du PDF acheté sans compte, accusé
						de réception d’une rétractation).
					</li>
					<li>France Travail : recherche de fiches métier, sans le contenu de votre CV.</li>
					<li>Google et GitHub : connexion, si vous choisissez ce moyen.</li>
				</ul>
				<p>
					Certains de ces prestataires peuvent traiter des données hors de l’Union européenne,
					notamment aux États-Unis. Garanties applicables à ces transferts : [À compléter].
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>5. Conservation</h2>
				<ul>
					<li>Compte, profil et CV : tant que le compte existe.</li>
					<li>
						Suppression d’un CV : le CV, ses aperçus, son PDF et ses résultats IA sont supprimés
						tout de suite.
					</li>
					<li>
						Suppression du compte : il est désactivé immédiatement, puis supprimé définitivement au
						bout de {ACCOUNT_GRACE_DAYS} jours avec le profil, les CV et les fichiers. Vous
						reconnecter avant cette échéance annule la suppression.
					</li>
					<li>
						Après cette suppression : les commandes et les journaux techniques restent, sans lien
						avec votre compte. Stripe conserve les paiements pour la comptabilité.
					</li>
					<li>
						PDF acheté sans compte : la copie de votre CV est effacée dès que le PDF est prêt, et le
						lien de téléchargement fonctionne 30 jours. Conservation du fichier PDF, de l’email
						d’achat et de la copie du CV si le paiement ou la fabrication n’aboutit pas : [À
						compléter].
					</li>
					<li>
						Demandes de rétractation : à la suppression du compte, vos coordonnées sont effacées si
						la demande est close, sinon dès sa clôture. Demandes faites sans compte : [À compléter].
					</li>
					<li>Données de facturation : durée légale de conservation comptable.</li>
					<li>Sauvegardes techniques : [À compléter — durée de rotation chez l’hébergeur].</li>
				</ul>
			</section>
			<section className="flex flex-col gap-2">
				<h2>6. Vos droits</h2>
				<p>Conformément au RGPD, vous pouvez notamment :</p>
				<ul>
					<li>accéder à vos données et les rectifier dans le profil / éditeur ;</li>
					<li>
						demander l’effacement via « Supprimer mon compte » dans votre profil (compte désactivé
						tout de suite, suppression définitive après {ACCOUNT_GRACE_DAYS} jours) ;
					</li>
					<li>
						récupérer vos données via « Télécharger mes données » dans votre profil : une archive
						ZIP avec votre compte, votre profil, vos CV, votre historique et vos PDF ;
					</li>
					<li>vous opposer ou limiter certains traitements lorsque la loi le permet ;</li>
					<li>introduire une réclamation auprès de la CNIL.</li>
				</ul>
				<p>
					Sans compte (achat d’un PDF, rétractation), adressez votre demande au contact indiqué plus
					bas. Pour renoncer à un achat, utilisez la page{" "}
					<Link href="/retractation" className={linkClass}>
						rétractation
					</Link>
					.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>7. Cookies</h2>
				<p>
					Nous utilisons des cookies / stockage nécessaires à la session et au fonctionnement du
					site. Pas de traceurs publicitaires ni d’analytics.
				</p>
				<p>
					Votre navigateur garde aussi, sur votre appareil, le thème clair ou sombre, des réglages
					de modèle et, sans compte, le brouillon de votre CV (photo comprise). Effacer les données
					du site dans votre navigateur les supprime.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>8. Contact</h2>
				<p>
					Pour exercer vos droits ou poser une question RGPD : contact indiqué dans les{" "}
					<Link href="/mentions-legales" className={linkClass}>
						mentions légales
					</Link>
					.
				</p>
			</section>
		</LegalPageShell>
	);
}
