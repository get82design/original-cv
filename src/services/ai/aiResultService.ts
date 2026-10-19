import { prisma } from "../../../lib/prisma";
import type { Prisma } from "../../../generated/prisma/client";
import { NotFoundError } from "../errors";
import {
	aiResultFeatureSchema,
	aiResultPayloadSchemas,
	type AiResultDto,
	type AiResultFeature,
	type AiResultPayloadMap,
} from "../schemas/aiResult.schema";

/** Nombre max de résultats conservés par CV (les plus anciens sont supprimés). */
export const MAX_AI_RESULTS_PER_CV = 50;

export type AiResultInput<F extends AiResultFeature = AiResultFeature> = {
	cvId: string | null;
	feature: F;
	title: string;
	payload: AiResultPayloadMap[F];
};

/** Résultat tout juste conservé (le client l’ajoute à son onglet IA sans re-lister). */
export type SavedAiResult = { id: string; createdAt: Date; title: string };

type Tx = Prisma.TransactionClient;

type AiResultRow = {
	id: string;
	feature: string;
	title: string;
	createdAt: Date;
	appliedAt: Date | null;
	payload: Prisma.JsonValue;
};

/** Valide le payload stocké ; renvoie null si la forme a changé (ligne ignorée). */
function toDto(row: AiResultRow): AiResultDto | null {
	const feature = aiResultFeatureSchema.safeParse(row.feature);
	if (!feature.success) return null;
	const payload = aiResultPayloadSchemas[feature.data].safeParse(row.payload);
	if (!payload.success) return null;
	return {
		id: row.id,
		feature: feature.data,
		title: row.title,
		createdAt: row.createdAt,
		appliedAt: row.appliedAt,
		payload: payload.data,
	} as AiResultDto;
}

export class AiResultService {
	/** Vérifie tôt (avant l’appel Gemini) que le CV appartient à l’utilisateur. */
	async assertCvOwned(userId: string, cvId: string | null | undefined): Promise<void> {
		if (!cvId) return;
		const owned = await prisma.cV.findFirst({ where: { id: cvId, userId }, select: { id: true } });
		if (!owned) throw new NotFoundError("CV", cvId);
	}

	/**
	 * Crée le résultat dans la transaction de débit (payé ⇒ conservé), puis purge
	 * les plus anciens au-delà du plafond du CV. Ownership du CV vérifié ici.
	 */
	async createInTx(tx: Tx, userId: string, input: AiResultInput): Promise<SavedAiResult> {
		if (input.cvId) {
			const owned = await tx.cV.findFirst({
				where: { id: input.cvId, userId },
				select: { id: true },
			});
			if (!owned) throw new NotFoundError("CV", input.cvId);
		}

		const created = await tx.aiResult.create({
			data: {
				userId,
				cvId: input.cvId,
				feature: input.feature,
				title: input.title.slice(0, 200),
				payload: input.payload as Prisma.InputJsonValue,
			},
			select: { id: true, createdAt: true, title: true },
		});

		const overflow = await tx.aiResult.findMany({
			where: { userId, cvId: input.cvId },
			orderBy: [{ createdAt: "desc" }, { id: "desc" }],
			skip: MAX_AI_RESULTS_PER_CV,
			select: { id: true },
		});
		if (overflow.length > 0) {
			await tx.aiResult.deleteMany({ where: { id: { in: overflow.map((r) => r.id) } } });
		}

		return created;
	}

	/** Résultats d’un CV (récents d’abord). `cvId` null = CV pas encore enregistré. */
	async list(userId: string, cvId: string | null): Promise<AiResultDto[]> {
		const rows = await prisma.aiResult.findMany({
			where: { userId, cvId },
			orderBy: [{ createdAt: "desc" }, { id: "desc" }],
			take: MAX_AI_RESULTS_PER_CV,
		});
		return rows.map(toDto).filter((r): r is AiResultDto => r !== null);
	}

	async delete(userId: string, id: string): Promise<void> {
		await prisma.aiResult.deleteMany({ where: { id, userId } });
	}

	/** Efface tous les résultats d’un CV (« Tout effacer »). */
	async clear(userId: string, cvId: string | null): Promise<void> {
		await prisma.aiResult.deleteMany({ where: { userId, cvId } });
	}

	/**
	 * Rattache à un CV les résultats générés avant son premier enregistrement.
	 * Ne touche que les résultats sans CV de l’utilisateur ; plafond du CV ré-appliqué.
	 */
	async attachToCv(userId: string, cvId: string, ids: string[]): Promise<void> {
		await this.assertCvOwned(userId, cvId);
		if (ids.length === 0) return;
		await prisma.$transaction(async (tx) => {
			await tx.aiResult.updateMany({
				where: { id: { in: ids }, userId, cvId: null },
				data: { cvId },
			});
			const overflow = await tx.aiResult.findMany({
				where: { userId, cvId },
				orderBy: [{ createdAt: "desc" }, { id: "desc" }],
				skip: MAX_AI_RESULTS_PER_CV,
				select: { id: true },
			});
			if (overflow.length > 0) {
				await tx.aiResult.deleteMany({ where: { id: { in: overflow.map((r) => r.id) } } });
			}
		});
	}

	/** Marque une reformulation comme appliquée (idempotent). */
	async markRewriteApplied(userId: string, id: string): Promise<void> {
		const { count } = await prisma.aiResult.updateMany({
			where: { id, userId, feature: "REWRITE_SECTION", appliedAt: null },
			data: { appliedAt: new Date() },
		});
		if (count === 0) {
			const exists = await prisma.aiResult.findFirst({
				where: { id, userId, feature: "REWRITE_SECTION" },
				select: { id: true },
			});
			if (!exists) throw new NotFoundError("AI_RESULT", id);
		}
	}
}

export const aiResultService = new AiResultService();
