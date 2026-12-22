import { describe, expect, it } from "vitest";
import { createInitCompetence } from "@/features/cv-editor/component/template/components/competence/initCompetence";
import { createInitSkill } from "@/features/cv-editor/component/template/components/skill/initSkill";
import { createInitTag } from "@/features/cv-editor/component/template/components/tag/initTag";
import { cvSaveSchema } from "@/services/schemas/cvSave.schema";

describe("titre des groupes skill / compétence / tag", () => {
	it("un nouveau groupe n'a pas de titre technique", () => {
		expect(createInitSkill().content.title).toBe("");
		expect(createInitCompetence().content.title).toBe("");
		expect(createInitTag().content.title).toBe("");
	});

	it("la sauvegarde accepte un titre de groupe vide", () => {
		const datas = cvSaveSchema.shape.datas;
		const result = datas.safeParse({
			skillGroup: { content: [{ clientKey: "g", order: 1, content: { title: "" } }] },
			competenceGroup: { content: [{ clientKey: "g", order: 1, content: { title: "" } }] },
			tagGroup: { content: [{ clientKey: "g", order: 1, content: { title: "" } }] },
		});
		expect(result.success).toBe(true);
	});
});
