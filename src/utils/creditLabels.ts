/**
 * Noms affichés des crédits (front uniquement : la BDD et l'API gardent « credits »).
 * - paid : crédits payants → « Original(s) »
 * - free : crédits gratuits → « Mini(s) »
 */
export const CREDIT_LABELS = {
	paid: { singular: "Original", plural: "Originals" },
	free: { singular: "Mini", plural: "Minis" },
} as const;

export type CreditKind = keyof typeof CREDIT_LABELS;

/** Nom seul, accordé au nombre : « Original » / « Originals ». */
export const creditName = (kind: CreditKind, n: number): string =>
	n > 1 ? CREDIT_LABELS[kind].plural : CREDIT_LABELS[kind].singular;

/** Quantité + nom : « 1 Original », « 3 Minis ». */
export const formatCredits = (kind: CreditKind, n: number): string => `${n} ${creditName(kind, n)}`;
