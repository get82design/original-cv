import { isTrpcCode } from "@/utils/clientError";

/** CV inexistant ou d'un autre compte : même message, pour ne pas révéler qu'il existe. */
export function isCvUnavailable(err: unknown): boolean {
	return isTrpcCode(err, "NOT_FOUND") || isTrpcCode(err, "FORBIDDEN");
}

/** Réessayer n'a de sens que pour une panne passagère (3 fois, comme React Query par défaut). */
export function shouldRetryCvLoad(failureCount: number, err: unknown): boolean {
	return !isCvUnavailable(err) && failureCount < 3;
}
