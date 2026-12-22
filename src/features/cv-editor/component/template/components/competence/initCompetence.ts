import type { ListItem } from "@utils/type";
import { v4 as uuid } from "uuid";
import type { CompetenceGroupItemContentInput } from "@/services/schemas/cvSave.schema";
import type { CompetenceContentSettings } from "@/services/schemas/cvTemplate.schema";

const defaultSettings: CompetenceContentSettings = {
	groupTitle: {
		sizeModel: "18px",
		weightModel: 600,
		colorSelect: "primaryColor",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
		textAlign: "left",
	},
	competences: {
		sizeModel: "18px",
		weightModel: 600,
		colorSelect: "primaryColor",
		sizeSelect: "md",
		weightSelect: "md",
		withPrimaryColor: true,
		textAlign: "left",
	},
	withGroupTitle: false,
	columns: 2,
};

export function createInitCompetence(opts?: {
	order?: number;
	settings?: CompetenceContentSettings;
}): ListItem<CompetenceGroupItemContentInput> {
	return {
		clientKey: `competenceGroup-${uuid()}`,
		order: opts?.order ?? 1,
		content: {
			title: "",
			competences: [
				{
					clientKey: `competence-${uuid()}`,
					order: 1,
					content: {
						competenceId: undefined,
						name: "",
					},
				},
			],
			settings: opts?.settings ?? defaultSettings,
		},
	};
}
