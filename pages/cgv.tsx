import Link from "next/link";
import type { PropsWithChildren } from "react";
import { LegalPageShell } from "@/components/legal/LegalPageShell";
import { CGV_VERSION } from "@/utils/salesTerms";
import { formatIsoDay } from "@/utils/withdrawal";

const linkClass = "text-primary hover:underline dark:text-primary-dark";

/** Champ que l'éditeur doit encore remplir, visible tant qu'il ne l'est pas. */
const ToFill = ({ children }: PropsWithChildren) => (
	<span className="font-medium text-amber-700 dark:text-amber-300">[À compléter : {children}]</span>
);

/** Toute modification du texte impose de changer `CGV_VERSION`. */
export default function CgvPage() {
	return (
		<LegalPageShell
			title="Conditions générales de vente"
			description="Règles applicables aux achats payants effectués sur OriginalCV."
			versionNote={`Version du ${formatIsoDay(CGV_VERSION)} — projet, à faire valider par un juriste.`}
		>
			<p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
				Preprod — projet de conditions non validé par un juriste. Les champs « [À compléter…] »
				doivent être remplis avant toute ouverture commerciale.
			</p>
			<section className="flex flex-col gap-2">
				<h2>1. Vendeur</h2>
				<p>
					Le site OriginalCV est édité par <ToFill>nom et forme juridique</ToFill>,{" "}
					<ToFill>adresse</ToFill>, SIREN <ToFill>numéro</ToFill>,{" "}
					<ToFill>numéro de TVA le cas échéant</ToFill>. Contact : <ToFill>e-mail</ToFill> et{" "}
					<ToFill>téléphone</ToFill>.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>2. Champ d’application</h2>
				<p>
					Ces conditions s’appliquent aux achats payants effectués sur le site par des
					consommateurs. Elles complètent les{" "}
					<Link href="/cgu" className={linkClass}>
						conditions générales d’utilisation
					</Link>
					. La version applicable est celle acceptée au moment de l’achat. L’acheteur doit être
					majeur ou disposer de l’accord de son représentant légal.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>3. Produits</h2>
				<ul>
					<li>
						PDF sans compte : un CV au format PDF, sans logo, téléchargeable pendant 30 jours grâce
						à un lien personnel ; le CV est figé au moment du paiement.
					</li>
					<li>
						Modèle premium : le droit de télécharger ses CV avec ce modèle depuis son compte ;
						chaque téléchargement utilise un crédit ; les crédits éventuellement inclus sont
						indiqués avant l’achat.
					</li>
					<li>
						Pack de crédits : des Originals (crédits payants) et, selon le pack, des Minis (crédits
						offerts), pour les téléchargements et certaines fonctions d’intelligence artificielle,
						aux tarifs affichés dans l’application.
					</li>
					<li>Emplacement de CV : la possibilité d’enregistrer un CV supplémentaire.</li>
				</ul>
				<p>
					Les crédits n’ont pas de date d’expiration ; ils ne peuvent être ni cédés, ni échangés
					contre de l’argent, sous réserve des articles 6, 7 et 8. Le solde est limité à 50
					Originals et 50 Minis. Un même CV peut être téléchargé trois fois par période de 24
					heures. Les modèles débloqués et les emplacements achetés restent disponibles tant que le
					compte existe et que le service est exploité.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>4. Prix et paiement</h2>
				<p>
					Les prix sont indiqués en euros, toutes taxes comprises.{" "}
					<ToFill>si la franchise s’applique : TVA non applicable, article 293 B du CGI.</ToFill> Le
					prix dû est celui affiché avant la validation du paiement, promotions comprises. Le
					paiement s’effectue en une fois, par l’intermédiaire de Stripe. OriginalCV n’a pas accès
					au numéro complet de la carte bancaire.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>5. Commande et livraison</h2>
				<p>
					Le client choisit un produit, vérifie son prix, accepte les présentes conditions, puis
					valide le paiement. Un e-mail confirme la commande et contient les conditions acceptées.
					Les crédits, modèles et emplacements sont ajoutés au compte dès la confirmation du
					paiement. Le PDF sans compte est généré aussitôt, puis son lien est affiché et envoyé par
					e-mail. Si la génération échoue, le client peut la relancer sans repayer ; si le PDF ne
					peut toujours pas être fourni, il est remboursé intégralement. Aucun crédit n’est débité
					pour un téléchargement qui a échoué.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>6. Droit de rétractation</h2>
				<p>
					Le client dispose de 14 jours à compter de l’achat pour se rétracter, sans donner de
					motif.
				</p>
				<p>
					PDF sans compte : ce contenu numérique est fourni immédiatement ; le client qui a demandé
					cette fourniture immédiate et reconnu perdre son droit de rétractation ne peut plus se
					rétracter une fois la fourniture commencée.
				</p>
				<p>
					Pack, modèle premium et emplacement : le client conserve son droit pendant 14 jours. S’il
					a demandé à utiliser son achat immédiatement, le remboursement est réduit de la part déjà
					utilisée :
				</p>
				<ul>
					<li>
						pour un pack, le prix payé est divisé par le nombre d’Originals du pack, puis multiplié
						par le nombre d’Originals non utilisés, et les Minis du pack non utilisés sont retirés ;
					</li>
					<li>
						pour un modèle premium, remboursement intégral si aucun CV n’a été téléchargé avec ce
						modèle et si les crédits inclus n’ont pas été utilisés{" "}
						<ToFill>règle après utilisation à fixer</ToFill> ;
					</li>
					<li>
						pour un emplacement <ToFill>règle à fixer ; à défaut, remboursement intégral</ToFill>.
					</li>
				</ul>
				<p>Les crédits, modèles et emplacements remboursés sont retirés du compte.</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>7. Exercer son droit</h2>
				<p>
					Le client peut utiliser la fonction «{" "}
					<Link href="/retractation" className={linkClass}>
						Renoncer au contrat ici
					</Link>{" "}
					», accessible en bas de chaque page et depuis son profil pendant tout le délai. Il indique
					son nom, son achat et son adresse e-mail, puis confirme. Un accusé de réception daté lui
					est envoyé par e-mail. Il peut aussi envoyer le formulaire ci-dessous, ou toute autre
					déclaration claire, à <ToFill>e-mail</ToFill>. Le remboursement est effectué au plus tard
					14 jours après réception de la demande, par le moyen de paiement utilisé pour l’achat.
				</p>
				<p className="rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-700">
					Formulaire : « À l’attention de <ToFill>nom, adresse et e-mail du vendeur</ToFill> : Je
					vous notifie ma rétractation du contrat portant sur : [produit]. Commandé le : [date]. Nom
					et adresse du consommateur : […]. Date, et signature en cas d’envoi sur papier : […]. »
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>8. Autres remboursements</h2>
				<p>
					En dehors de la rétractation et des garanties légales, un achat n’est pas remboursé, sauf
					erreur de facturation ou défaut du service. En cas d’arrêt définitif du service, les
					clients sont prévenus au moins <ToFill>30</ToFill> jours à l’avance et les Originals
					achetés et non utilisés sont remboursés. La suppression du compte entraîne la perte des
					crédits restants, des modèles et des emplacements après le délai de 30 jours.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>9. Garanties légales</h2>
				<p>
					Le client bénéficie de la garantie légale de conformité et de la garantie des vices
					cachés.
				</p>
				<p>
					<ToFill>
						encadré officiel de l’annexe à l’article D. 211-3 (ou D. 211-4) du Code de la
						consommation à insérer sans le modifier
					</ToFill>
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>10. Responsabilité</h2>
				<p>
					OriginalCV ne garantit pas l’obtention d’un entretien ou d’un emploi. Les suggestions de
					l’intelligence artificielle peuvent contenir des erreurs : le client les relit avant de
					les utiliser. Cet article ne limite pas les droits que la loi accorde aux consommateurs.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>11. Données personnelles</h2>
				<p>
					Les données nécessaires à la commande sont traitées selon la{" "}
					<Link href="/politique-de-confidentialite" className={linkClass}>
						politique de confidentialité
					</Link>
					. Les données de facturation sont conservées pendant la durée légale.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>12. Réclamation et médiation</h2>
				<p>
					Le client adresse d’abord sa réclamation à <ToFill>e-mail</ToFill>. Si elle n’aboutit pas,
					il peut saisir gratuitement le médiateur de la consommation :{" "}
					<ToFill>nom, adresse postale, site internet</ToFill>.
				</p>
			</section>
			<section className="flex flex-col gap-2">
				<h2>13. Droit applicable</h2>
				<p>
					Le contrat est soumis au droit français. Un consommateur résidant dans un autre pays de
					l’Union européenne conserve la protection des règles impératives de son pays. En cas de
					litige, les tribunaux compétents sont ceux désignés par la loi.
				</p>
			</section>
		</LegalPageShell>
	);
}
