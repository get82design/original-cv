import type { GetServerSidePropsContext } from "next";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getServerSideProps } from "../../../pages/render/vignette/[template]";
import { seedTemplates } from "../../../prisma/seedDatas/cv-template";

function ctx(template: string, host = "localhost:3001") {
	return {
		params: { template },
		req: { headers: { host } },
	} as unknown as GetServerSidePropsContext;
}

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("page de rendu des vignettes", () => {
	it("répond notFound en production sans ENABLE_VIGNETTE_RENDER", async () => {
		vi.stubEnv("NODE_ENV", "production");
		vi.stubEnv("ENABLE_VIGNETTE_RENDER", "");
		expect(await getServerSideProps(ctx("stockholm"))).toEqual({ notFound: true });
	});

	it("répond notFound pour un template inconnu", async () => {
		expect(await getServerSideProps(ctx("inconnu"))).toEqual({ notFound: true });
	});

	it("rend chaque template seedé avec son profil, en JSON sérialisable", async () => {
		for (const { name } of seedTemplates) {
			const result = await getServerSideProps(ctx(name.toLowerCase()));
			expect("props" in result, name).toBe(true);
			if (!("props" in result)) continue;
			const props = await result.props;
			expect(props.templateName).toBe(name);
			expect(() => JSON.stringify(props)).not.toThrow();
			expect(props.formValues.modules?.length, name).toBeGreaterThan(0);
		}
	});

	it("absolutise la photo avec l’hôte de la requête, pas avec PDF_PRINT_BASE_URL", async () => {
		vi.stubEnv("PDF_PRINT_BASE_URL", "https://tunnel-perime.example");
		const result = await getServerSideProps(ctx("valencia", "localhost:3999"));
		if (!("props" in result)) throw new Error("props attendues");
		const { formValues } = await result.props;
		expect(formValues.photo).toMatch(/^http:\/\/localhost:3999\/assets\/demo-profiles\/.+\.jpg$/);
	});
});
