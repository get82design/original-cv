import { afterEach, describe, expect, it, vi } from "vitest";

import {
	bindCvFormHistoryClear,
	bindCvFormHistoryCommit,
	clearCvFormHistory,
	commitCvFormHistory,
} from "../../../src/features/cv-editor/utils/cvFormHistoryCommit";

describe("cvFormHistoryCommit", () => {
	// Les handlers sont des variables de module : on les détache après chaque test.
	afterEach(() => {
		bindCvFormHistoryCommit(null);
		bindCvFormHistoryClear(null);
	});

	it("sans handler lié, commit et clear sont sans effet et sans erreur", () => {
		expect(() => commitCvFormHistory()).not.toThrow();
		expect(() => clearCvFormHistory()).not.toThrow();
	});

	it("commit appelle le handler lié, à chaque appel", () => {
		const handler = vi.fn();
		bindCvFormHistoryCommit(handler);

		commitCvFormHistory();
		commitCvFormHistory();

		expect(handler).toHaveBeenCalledTimes(2);
	});

	it("clear appelle son propre handler, indépendant de commit", () => {
		const commit = vi.fn();
		const clear = vi.fn();
		bindCvFormHistoryCommit(commit);
		bindCvFormHistoryClear(clear);

		clearCvFormHistory();

		expect(clear).toHaveBeenCalledTimes(1);
		expect(commit).not.toHaveBeenCalled();

		commitCvFormHistory();
		expect(commit).toHaveBeenCalledTimes(1);
		expect(clear).toHaveBeenCalledTimes(1);
	});

	it("un nouveau handler remplace l'ancien", () => {
		const first = vi.fn();
		const second = vi.fn();
		bindCvFormHistoryCommit(first);
		bindCvFormHistoryCommit(second);

		commitCvFormHistory();

		expect(first).not.toHaveBeenCalled();
		expect(second).toHaveBeenCalledTimes(1);
	});

	it("lier null détache le handler (démontage du provider)", () => {
		const handler = vi.fn();
		bindCvFormHistoryCommit(handler);
		bindCvFormHistoryClear(handler);

		bindCvFormHistoryCommit(null);
		bindCvFormHistoryClear(null);
		commitCvFormHistory();
		clearCvFormHistory();

		expect(handler).not.toHaveBeenCalled();
	});

	it("n'attend pas de valeur de retour du handler", () => {
		bindCvFormHistoryCommit(() => 42 as never);

		expect(commitCvFormHistory()).toBeUndefined();
	});

	it("une exception du handler remonte à l'appelant", () => {
		bindCvFormHistoryCommit(() => {
			throw new Error("historique KO");
		});

		expect(() => commitCvFormHistory()).toThrow("historique KO");
	});
});
