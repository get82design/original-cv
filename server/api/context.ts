import type { CreateNextContextOptions } from "@trpc/server/adapters/next";
import type { PlanRole, UserRole } from "../../generated/prisma/enums";
import { prisma } from "../../lib/prisma";
import { getServerSession } from "next-auth";
import { authOptions } from "../auth";

export type AppSession = {
	user: {
		id: string;
		email: string;
		name?: string | null;
		plan?: PlanRole;
		role?: UserRole;
	};
};

type CreateContextOptions = {
	session?: AppSession | null;
} & Partial<CreateNextContextOptions>;

/** IP du client (proxy en premier) ; sert uniquement au rate-limit des endpoints publics. */
function readClientIp(req: CreateNextContextOptions["req"] | undefined): string | undefined {
	if (!req) return undefined;
	const forwarded = req.headers?.["x-forwarded-for"];
	const first = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0]?.trim();
	return first || req.socket?.remoteAddress || undefined;
}

export async function createTRPCContext(opts?: CreateContextOptions) {
	const clientIp = readClientIp(opts?.req);
	if (opts && "session" in opts && opts.session !== undefined) {
		return { prisma, session: opts.session, ...(clientIp ? { clientIp } : {}) };
	}
	// Runtime Next : lire le cookie / JWT
	const session =
		opts?.req && opts?.res ? await getServerSession(opts.req, opts.res, authOptions) : null;
	return { prisma, session, ...(clientIp ? { clientIp } : {}) };
}

export type Context = Awaited<ReturnType<typeof createTRPCContext>>;
