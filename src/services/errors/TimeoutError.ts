import { AppError } from "./AppError";

/** Un service externe (IA…) n’a pas répondu dans le délai prévu. */
export class TimeoutError extends AppError {
	constructor(
		message = "L’assistant met trop de temps à répondre. Rien n’a été décompté : réessayez dans quelques minutes.",
		details?: unknown,
	) {
		super("SERVICE_TIMEOUT", message, details);
	}
}
