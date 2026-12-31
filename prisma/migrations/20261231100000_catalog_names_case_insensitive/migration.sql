-- « Excel » et « excel » sont la même entrée du catalogue commun.
-- Index seulement : aucune donnée modifiée. Échoue si des doublons existent déjà (à fusionner avant).
-- Hors schema.prisma : Prisma ne sait pas décrire un index sur lower(name).

-- CreateIndex
CREATE UNIQUE INDEX "Skill_name_lower_key" ON "Skill" (lower("name"));

-- CreateIndex
CREATE UNIQUE INDEX "Competence_name_lower_key" ON "Competence" (lower("name"));

-- CreateIndex
CREATE UNIQUE INDEX "Tag_name_lower_key" ON "Tag" (lower("name"));
