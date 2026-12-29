import { Resend } from "resend";
import { formatIsoDay, formatParisDateTime } from "../../utils/withdrawal";

let resendClient: Resend | null = null;

function getResend(): Resend | null {
	const apiKey = process.env.RESEND_API_KEY?.trim();
	if (!apiKey) return null;
	if (!resendClient) {
		resendClient = new Resend(apiKey);
	}
	return resendClient;
}

/** Toute valeur saisie par un visiteur passe par ici avant d'entrer dans le HTML d'un email. */
export function escapeHtml(value: string): string {
	return value
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&#39;");
}

export async function sendPasswordResetEmail(to: string, resetUrl: string) {
	const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";
	const resend = isTest ? null : getResend();
	if (!resend) {
		console.log(
			isTest
				? "[mail] skip send in test — reset URL:"
				: "[mail] RESEND_API_KEY manquant — reset URL:",
			resetUrl,
		);
		return;
	}

	const { error } = await resend.emails.send({
		from: process.env.EMAIL_FROM ?? "OriginalCV <onboarding@resend.dev>",
		to,
		subject: "Réinitialisation de ton mot de passe",
		html: `
      <p>Tu as demandé une réinitialisation de mot de passe.</p>
      <p><a href="${resetUrl}">Choisir un nouveau mot de passe</a></p>
      <p>Ce lien expire dans 1 heure. Si tu n’es pas à l’origine de la demande, ignore ce mail.</p>
    `,
	});

	if (error) {
		console.error("[mail] Resend error", error);
		throw new Error("EMAIL_SEND_FAILED");
	}
}

export async function sendGuestPdfEmail(to: string, downloadUrl: string) {
	const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";
	const resend = isTest ? null : getResend();
	if (!resend) {
		console.log("[mail] RESEND_API_KEY manquant ou test — lien PDF invité:", downloadUrl);
		return;
	}

	const { error } = await resend.emails.send({
		from: process.env.EMAIL_FROM ?? "OriginalCV <onboarding@resend.dev>",
		to,
		subject: "Votre CV est prêt à télécharger",
		html: `
      <p>Merci pour votre achat. Votre CV est prêt.</p>
      <p><a href="${downloadUrl}">Télécharger mon CV (PDF)</a></p>
      <p>Ce lien reste valable 30 jours. Passé ce délai, votre CV est supprimé de nos serveurs.</p>
    `,
	});

	if (error) {
		console.error("[mail] Resend error", error);
		throw new Error("EMAIL_SEND_FAILED");
	}
}

export type WithdrawalReceiptEmail = {
	to: string;
	reference: string;
	firstName: string;
	lastName: string;
	productLabel: string | null;
	purchaseDate: string | null;
	purchaseReference: string | null;
	receivedAt: Date;
};

/**
 * Accusé de réception d'une rétractation : contenu de la déclaration, date et heure.
 * Renvoie false si rien n'est parti (clé absente ou test) : l'appelant ne doit pas dire « envoyé ».
 */
export async function sendWithdrawalReceiptEmail(input: WithdrawalReceiptEmail): Promise<boolean> {
	const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";
	const resend = isTest ? null : getResend();
	if (!resend) {
		// Pas de donnée personnelle dans les logs : la référence suffit à retrouver la demande.
		console.log(
			"[mail] RESEND_API_KEY manquant ou test — accusé de rétractation non envoyé:",
			input.reference,
		);
		return false;
	}

	const lines: [string, string | null][] = [
		["Nom", `${input.firstName} ${input.lastName}`],
		["Adresse e-mail", input.to],
		["Achat concerné", input.productLabel],
		["Date d'achat déclarée", input.purchaseDate ? formatIsoDay(input.purchaseDate) : null],
		["Référence déclarée", input.purchaseReference],
	];
	const items = lines
		.filter((line): line is [string, string] => Boolean(line[1]))
		.map(([label, value]) => `<li>${label} : ${escapeHtml(value)}</li>`)
		.join("");

	const { error } = await resend.emails.send({
		from: process.env.EMAIL_FROM ?? "OriginalCV <onboarding@resend.dev>",
		to: input.to,
		subject: "Accusé de réception de votre rétractation",
		html: `
      <p>Nous avons reçu votre déclaration de rétractation le ${escapeHtml(formatParisDateTime(input.receivedAt))}.</p>
      <p>Votre déclaration : « Je vous notifie ma rétractation du contrat portant sur l'achat ci-dessous. »</p>
      <ul>${items}</ul>
      <p>Numéro de demande : ${escapeHtml(input.reference)}</p>
      <p>Cet e-mail confirme la réception de votre demande. Nous l'examinons et revenons vers vous. Conservez-le.</p>
      <p>Si vous n'êtes pas à l'origine de cette demande, ignorez ce message.</p>
    `,
	});

	if (error) {
		console.error("[mail] Resend error", error);
		throw new Error("EMAIL_SEND_FAILED");
	}
	return true;
}
