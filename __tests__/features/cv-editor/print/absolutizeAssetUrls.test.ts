import { describe, expect, it } from "vitest";
import { absolutizeAssetUrls } from "@/features/cv-editor/print/buildPrintCvFormValues";

describe("absolutizeAssetUrls", () => {
	it("préfixe les chemins relatifs, laisse data URL et http", () => {
		const input = {
			photo: "/assets/img/User-avatar.svg.png",
			keep: "data:image/jpeg;base64,xxx",
			remote: "https://cdn.example/a.png",
			nested: { icon: "/icons/x.svg" },
		};
		const out = absolutizeAssetUrls(input, "https://tunnel.example");
		expect(out.photo).toBe("https://tunnel.example/assets/img/User-avatar.svg.png");
		expect(out.keep).toBe("data:image/jpeg;base64,xxx");
		expect(out.remote).toBe("https://cdn.example/a.png");
		expect(out.nested.icon).toBe("https://tunnel.example/icons/x.svg");
	});
});
