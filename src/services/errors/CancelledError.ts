import { AppError } from "./AppError";

/** L’utilisateur a annulé la demande (ou fermé la page) avant la réponse. */
export class CancelledError extends AppError {
	constructor(message = "Demande annulée.") {
		super("CANCELLED", message);
	}
}
