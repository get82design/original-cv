import { prisma } from "../../../lib/prisma";
import { getCvSlotOffer } from "../commons/cvSlots";
import { NotFoundError, ValidationError } from "../errors";

export type CvSlotCreditChoice = "free" | "paid";

const CV_SLOT_SPEND_LABEL = "Emplacement CV";

export type CvSlotCreditOptions = {
	costPaidCredits: number | null;
	costFreeCredits: number | null;
	canPayPaid: boolean;
	canPayFree: boolean;
};

export class CvSlotCreditService {
	/** Coûts en crédits de l'offre + ce que l'utilisateur peut payer avec son solde. */
	async getOptions(userId: string): Promise<CvSlotCreditOptions> {
		const [offer, user] = await Promise.all([
			getCvSlotOffer(),
			prisma.user.findUnique({
				where: { id: userId },
				select: { downloadCredits: true, freeDownloadsRemaining: true },
			}),
		]);
		if (!user) throw new NotFoundError("Utilisateur", userId);
		return {
			costPaidCredits: offer.costPaidCredits,
			costFreeCredits: offer.costFreeCredits,
			canPayPaid: offer.costPaidCredits !== null && user.downloadCredits >= offer.costPaidCredits,
			canPayFree:
				offer.costFreeCredits !== null && user.freeDownloadsRemaining >= offer.costFreeCredits,
		};
	}

	/**
	 * Achète 1 emplacement CV avec des crédits : débit + ajout du slot dans la même transaction.
	 * Le débit est conditionné au solde (`gte`) : deux achats simultanés ne passent pas sous 0.
	 */
	async buyWithCredits(
		userId: string,
		choice: CvSlotCreditChoice,
	): Promise<{ creditsSpent: number; extraStorageSlots: number }> {
		const offer = await getCvSlotOffer();
		const cost = choice === "free" ? offer.costFreeCredits : offer.costPaidCredits;
		if (cost === null) {
			throw new ValidationError(
				choice === "free"
					? "L'achat d'emplacement en crédits gratuits n'est pas proposé"
					: "L'achat d'emplacement en crédits payants n'est pas proposé",
			);
		}

		return prisma.$transaction(async (tx) => {
			const debited = await tx.user.updateMany({
				where:
					choice === "free"
						? { id: userId, freeDownloadsRemaining: { gte: cost } }
						: { id: userId, downloadCredits: { gte: cost } },
				data:
					choice === "free"
						? { freeDownloadsRemaining: { decrement: cost } }
						: { downloadCredits: { decrement: cost } },
			});
			if (debited.count !== 1) {
				const exists = await tx.user.findUnique({ where: { id: userId }, select: { id: true } });
				if (!exists) throw new NotFoundError("Utilisateur", userId);
				throw new ValidationError(
					choice === "free"
						? `Crédits gratuits insuffisants (il en faut ${cost})`
						: `Crédits payants insuffisants (il en faut ${cost})`,
				);
			}
			const updated = await tx.user.update({
				where: { id: userId },
				data: { extraStorageSlots: { increment: 1 } },
				select: { extraStorageSlots: true },
			});
			await tx.creditSpend.create({
				data: {
					userId,
					kind: "CV_SLOT",
					method: choice === "free" ? "FREE" : "PAID",
					creditsSpent: cost,
					label: CV_SLOT_SPEND_LABEL,
				},
			});
			return { creditsSpent: cost, extraStorageSlots: updated.extraStorageSlots };
		});
	}
}

export const cvSlotCreditService = new CvSlotCreditService();
