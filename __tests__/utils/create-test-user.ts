import { randomUUID } from "node:crypto";
import { prismaTest } from "../../lib/prismaTest";

export async function createTestUser() {
	return prismaTest.user.create({
		data: {
			name: "Test",
			// UUID et non Date.now() : deux appels dans la même milliseconde donnaient le même email.
			email: `test-${randomUUID()}@test.com`,
			password: "123",
		},
	});
}
