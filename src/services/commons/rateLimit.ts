import { TooManyRequestsError } from "../errors";

/**
 * Limiteur en mémoire (fenêtre glissante). Best-effort : propre à une instance serveur,
 * remis à zéro au redémarrage. Suffit à freiner un abus simple sur un endpoint public.
 */
export class RateLimiter {
	private readonly hits = new Map<string, number[]>();

	constructor(
		private readonly max: number,
		private readonly windowMs: number,
		private readonly message = "Trop de tentatives. Réessayez dans quelques minutes.",
	) {}

	check(key: string, now = Date.now()): void {
		const recent = (this.hits.get(key) ?? []).filter((t) => now - t < this.windowMs);
		if (recent.length >= this.max) {
			this.hits.set(key, recent);
			throw new TooManyRequestsError(this.message);
		}
		recent.push(now);
		this.hits.set(key, recent);
	}

	reset(): void {
		this.hits.clear();
	}
}
