// Hook PostToolUse (Edit|Write) : formate avec Biome le seul fichier édité.
// Lit le JSON du hook sur stdin. Ne bloque jamais : toujours exit 0.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const EXTENSIONS = /\.(ts|tsx|mts|cts|js|mjs|cjs)$/;

try {
	const payload = JSON.parse(readFileSync(0, "utf8"));
	const file = payload?.tool_response?.filePath ?? payload?.tool_input?.file_path;
	if (typeof file === "string" && EXTENSIONS.test(file)) {
		// Un seul fichier nommé : jamais de --write sur un dossier (diffs hors scope).
		spawnSync("npx", ["biome", "check", "--write", "--no-errors-on-unmatched", `"${file}"`], {
			cwd: payload.cwd ?? process.cwd(),
			shell: true,
			stdio: "ignore",
		});
	}
} catch {
	// Entrée illisible : on ne casse pas l'édition.
}
process.exit(0);
