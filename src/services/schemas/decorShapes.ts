/**
 * Clés des formes SVG de décor (`kind: "svgShape"`). Liste fermée : le serveur n'accepte que ces clés,
 * donc aucun SVG fourni par un utilisateur. Le dessin de chaque forme vit côté éditeur
 * (`kit-dnd/shared/decor/svgShapeCatalog.ts`) ; un test vérifie que les deux listes concordent.
 *
 * Formes provisoires (dessinées à la main) : à remplacer par les SVG Illustrator en gardant la clé.
 */
export const DECOR_SHAPE_KEYS = ["wave-duo", "wave-band", "blob-corner", "arch-panel", "rounded-panel"] as const;

export type DecorShapeKey = (typeof DECOR_SHAPE_KEYS)[number];
