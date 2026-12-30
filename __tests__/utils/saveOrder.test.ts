import { describe, expect, it } from "vitest";
import { withUniqueOrder } from "../../src/utils/saveOrder";

const orders = (items: { order?: number }[], first: 0 | 1) =>
	withUniqueOrder(items, first).map(({ order }) => order);

describe("withUniqueOrder", () => {
	it("garde les numéros reçus s'ils sont distincts, même désordonnés", () => {
		expect(orders([{ order: 3 }, { order: 1 }, { order: 7 }], 1)).toEqual([3, 1, 7]);
	});

	it("sans numéro : position dans la liste", () => {
		expect(orders([{}, {}], 0)).toEqual([0, 1]);
		expect(orders([{}, {}], 1)).toEqual([1, 2]);
	});

	it("numéro en double : la position fait foi pour toute la liste", () => {
		expect(orders([{ order: 1 }, { order: 3 }, { order: 3 }], 1)).toEqual([1, 2, 3]);
		// Numéro absent dont la position est déjà prise
		expect(orders([{ order: 2 }, {}], 1)).toEqual([1, 2]);
	});
});
