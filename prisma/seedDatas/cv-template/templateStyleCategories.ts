import { TemplateStyleCategory } from "../../../generated/prisma/enums";

/**
 * Style marketing par nom de template seed.
 * Tout nouveau template doit être ajouté ici (sinon le seed throw).
 */
export const TEMPLATE_STYLE_BY_NAME: Record<string, TemplateStyleCategory> = {
	// Classique
	Stockholm: TemplateStyleCategory.CLASSIC,
	Kyoto: TemplateStyleCategory.CLASSIC,
	Oslo: TemplateStyleCategory.CLASSIC,
	Geneva: TemplateStyleCategory.CLASSIC,
	Helsinki: TemplateStyleCategory.CLASSIC,
	Nara: TemplateStyleCategory.CLASSIC,
	Reykjavik: TemplateStyleCategory.CLASSIC,
	Eindhoven: TemplateStyleCategory.CLASSIC,
	Oxford: TemplateStyleCategory.CLASSIC,
	Prague: TemplateStyleCategory.CLASSIC,
	// Moderne
	Austin: TemplateStyleCategory.MODERN,
	Portland: TemplateStyleCategory.MODERN,
	Tallinn: TemplateStyleCategory.MODERN,
	Zurich: TemplateStyleCategory.MODERN,
	Chicago: TemplateStyleCategory.MODERN,
	Tokyo: TemplateStyleCategory.MODERN,
	Madrid: TemplateStyleCategory.MODERN,
	Barcelona: TemplateStyleCategory.MODERN,
	// Créatif
	Denver: TemplateStyleCategory.CREATIVE,
	Seoul: TemplateStyleCategory.CREATIVE,
	Shenzhen: TemplateStyleCategory.CREATIVE,
	Budapest: TemplateStyleCategory.CREATIVE,
	Lisbon: TemplateStyleCategory.CREATIVE,
	Florence: TemplateStyleCategory.CREATIVE,
	// Professionnel
	Singapore: TemplateStyleCategory.PROFESSIONAL,
	Toronto: TemplateStyleCategory.PROFESSIONAL,
	Frankfurt: TemplateStyleCategory.PROFESSIONAL,
	Brussels: TemplateStyleCategory.PROFESSIONAL,
	Copenhagen: TemplateStyleCategory.PROFESSIONAL,
	Glasgow: TemplateStyleCategory.PROFESSIONAL,
	Krakow: TemplateStyleCategory.PROFESSIONAL,
	// Audacieux
	Amsterdam: TemplateStyleCategory.BOLD,
	Rotterdam: TemplateStyleCategory.BOLD,
	Dublin: TemplateStyleCategory.BOLD,
	Antwerp: TemplateStyleCategory.BOLD,
	Cologne: TemplateStyleCategory.BOLD,
	Ghent: TemplateStyleCategory.BOLD,
	Berlin: TemplateStyleCategory.BOLD,
	Hamburg: TemplateStyleCategory.BOLD,
	Seattle: TemplateStyleCategory.BOLD,
	Munich: TemplateStyleCategory.BOLD,
	Milan: TemplateStyleCategory.BOLD,
	Genoa: TemplateStyleCategory.BOLD,
	Naples: TemplateStyleCategory.BOLD,
	Lyon: TemplateStyleCategory.BOLD,
	Bordeaux: TemplateStyleCategory.BOLD,
	Vienna: TemplateStyleCategory.BOLD,
	Bruges: TemplateStyleCategory.BOLD,
	Porto: TemplateStyleCategory.BOLD,
	Bilbao: TemplateStyleCategory.BOLD,
	// Premium
	Valencia: TemplateStyleCategory.CREATIVE,
	Seville: TemplateStyleCategory.PROFESSIONAL,
	Rome: TemplateStyleCategory.BOLD,
	Athens: TemplateStyleCategory.BOLD,
	Venice: TemplateStyleCategory.PROFESSIONAL,
	Lima: TemplateStyleCategory.CREATIVE,
	Quito: TemplateStyleCategory.CLASSIC,
	Accra: TemplateStyleCategory.CREATIVE,
	Bogota: TemplateStyleCategory.MODERN,
	Santiago: TemplateStyleCategory.BOLD,
	Nairobi: TemplateStyleCategory.MODERN,
};

export function styleCategoryForTemplateName(name: string): TemplateStyleCategory {
	const category = TEMPLATE_STYLE_BY_NAME[name];
	if (!category) {
		throw new Error(
			`styleCategory manquant pour le template "${name}" — ajouter une entrée dans templateStyleCategories.ts`,
		);
	}
	return category;
}
