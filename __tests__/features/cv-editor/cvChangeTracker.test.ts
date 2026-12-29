import { describe, expect, it } from "vitest";
import { createCvChangeTracker } from "../../../src/features/cv-editor/utils/cvChangeTracker";

function setup(
	initial: Record<string, unknown> = { title: "CV", datas: { header: { nom: "A" } } },
) {
	let value: unknown = initial;
	const tracker = createCvChangeTracker(() => value);
	return { tracker, set: (v: unknown) => (value = v) };
}

describe("createCvChangeTracker", () => {
	it("CV seulement ouvert : aucune modification", () => {
		const { tracker, set } = setup();
		expect(tracker.hasChanges()).toBe(false);
		// Réglages automatiques posés avant la première interaction
		set({ title: "CV", layout: { columns: 2 } });
		tracker.snapshot();
		expect(tracker.hasChanges()).toBe(false);
	});

	it("saisie après la première interaction : modification détectée, même après d'autres clics", () => {
		const { tracker, set } = setup();
		tracker.snapshot();
		set({ title: "CV", datas: { header: { nom: "AB" } } });
		tracker.snapshot();
		expect(tracker.hasChanges()).toBe(true);
	});

	it("retour au contenu de départ : plus rien à perdre", () => {
		const { tracker, set } = setup({ title: "CV" });
		tracker.snapshot();
		set({ title: "CV 2" });
		set({ title: "CV" });
		expect(tracker.hasChanges()).toBe(false);
	});

	it("ignore les champs vides ajoutés au montage, pas l'effacement d'un texte", () => {
		const { tracker, set } = setup({ title: "CV" });
		tracker.snapshot();
		set({ title: "CV", periode: "", photo: null, lieu: undefined });
		expect(tracker.hasChanges()).toBe(false);
		set({ title: "" });
		expect(tracker.hasChanges()).toBe(true);
	});

	it("après enregistrement ou chargement : repart de zéro", () => {
		const { tracker, set } = setup();
		tracker.snapshot();
		set({ title: "Autre" });
		tracker.markClean();
		expect(tracker.hasChanges()).toBe(false);
		tracker.snapshot();
		expect(tracker.hasChanges()).toBe(false);
		set({ title: "Encore autre" });
		expect(tracker.hasChanges()).toBe(true);
	});
});
