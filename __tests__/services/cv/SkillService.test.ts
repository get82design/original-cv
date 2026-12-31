import { describe, expect, it } from "vitest";
import { Level } from "../../../generated/prisma/client";
import { prismaTest } from "../../../lib/prismaTest";
import { skillService } from "../../../src/services/commons/skillService";
import { cvService } from "../../../src/services/cv/cvService";
import { cvSkillGroupService } from "../../../src/services/cv/cvSkillGroupService";
import { cvSkillService } from "../../../src/services/cv/cvSkillService";
import { ConflictError, NotFoundError } from "../../../src/services/errors";
import { createTestTemplate } from "../../utils/create-test-template";
import { createTestUser } from "../../utils/create-test-user";

describe("SkillService.create", () => {
	it("creates a skill", async () => {
		const skill = await skillService.create({
			name: "Skill 1",
		});
		expect(skill.name).toBe("Skill 1");
	});

	it("returns existing skill if it already exists", async () => {
		const skill = await skillService.create({
			name: "Skill 1",
		});
		const existingSkill = await skillService.create({
			name: "Skill 1",
		});
		expect(existingSkill.id).toBe(skill.id);
	});

	it("trims skill name and keeps its spelling", async () => {
		const skill = await skillService.create({
			name: " React ",
		});

		expect(skill.name).toBe("React");
	});
});

describe("SkillService.findAll", () => {
	it("returns all skills sorted by name", async () => {
		await skillService.create({
			name: "Skill 1",
		});
		await skillService.create({
			name: "Experience 2",
		});
		await skillService.create({
			name: "Skill 3",
		});
		const skills = await skillService.findAll();
		expect(skills).toHaveLength(3);
		expect(skills[0]!.name).toBe("Experience 2");
		expect(skills[1]!.name).toBe("Skill 1");
		expect(skills[2]!.name).toBe("Skill 3");
	});

	it("returns empty array if no skill exists", async () => {
		const result = await skillService.findAll();

		expect(result).toEqual([]);
	});
});

describe("SkillService.update", () => {
	it("updates a skill", async () => {
		const skill = await skillService.create({
			name: "Skill 1",
		});
		const updatedSkill = await skillService.update(skill.id, {
			name: "Skill 2",
		});
		expect(updatedSkill.name).toBe("Skill 2");
	});

	it("throws if skill does not exist", async () => {
		await expect(
			skillService.update("unknown-id", {
				name: "React",
			}),
		).rejects.toThrow(NotFoundError);
	});

	it("ignores case: same entry on create, conflict on update, own spelling can be fixed", async () => {
		const entry = await skillService.create({ name: "exCEL" });
		const other = await skillService.create({ name: "Word" });

		expect((await skillService.create({ name: " Excel " })).id).toBe(entry.id);
		await expect(skillService.update(other.id, { name: "EXCEL" })).rejects.toThrow(ConflictError);
		expect((await skillService.update(entry.id, { name: "Excel" })).name).toBe("Excel");
	});

	it("database refuses two names that differ only by case", async () => {
		await prismaTest.skill.create({ data: { name: "Excel" } });
		await expect(prismaTest.skill.create({ data: { name: "EXCEL" } })).rejects.toThrow(
			/Unique constraint failed/,
		);
	});

	it("throws if new name already exists", async () => {
		const skill = await skillService.create({
			name: "Skill 1",
		});
		await skillService.create({
			name: "Skill 2",
		});
		await expect(
			skillService.update(skill.id, {
				name: "Skill 2",
			}),
		).rejects.toThrow(ConflictError);
	});
});

describe("SkillService.delete", () => {
	it("deletes a skill", async () => {
		const skill = await skillService.create({
			name: "Skill 1",
		});
		await skillService.delete(skill.id);
		const skills = await skillService.findAll();
		expect(skills).toHaveLength(0);
	});

	it("throws if skill does not exist", async () => {
		await expect(skillService.delete("unknown-id")).rejects.toThrow(NotFoundError);
	});

	it("throws if skill is used", async () => {
		const skill = await skillService.create({
			name: "React",
		});

		const user = await createTestUser();
		const template = await createTestTemplate();

		const cv = await cvService.create({
			userId: user.id,
			templateId: template.id,
			title: "Mon CV",
		});

		const group = await cvSkillGroupService.create(cv.id, {
			title: "Group 1",
			order: 1,
			skills: [],
		});

		await cvSkillService.create(group.id, {
			skillId: skill.id,
			level: Level.Expert,
			order: 1,
		});

		await expect(skillService.delete(skill.id)).rejects.toThrow(ConflictError);
	});
});
