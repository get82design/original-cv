import {
	DEMO_PHOTO_SOURCES,
	photoSourcesToComplete,
	REQUIRED_PHOTO_PROOF_FIELDS,
} from "../src/features/models-list/demoProfiles/photoSources";

/** Liste ce qui manque au registre de provenance des photos exemples (bloquant avant la prod). */
function main() {
	const todo = photoSourcesToComplete();
	if (todo.length === 0) {
		console.log(`OK — ${DEMO_PHOTO_SOURCES.length} photo(s) exemple(s) documentée(s).`);
		return;
	}

	for (const source of todo) {
		const missing =
			source.origin === "a-renseigner"
				? ["origin"]
				: REQUIRED_PHOTO_PROOF_FIELDS.filter((field) => !source[field]?.trim());
		console.log(`- ${source.profileId} : manque ${missing.join(", ")}`);
	}
	console.log(
		`\n${todo.length}/${DEMO_PHOTO_SOURCES.length} photo(s) à compléter (photoSources.ts).`,
	);
	process.exitCode = 1;
}

main();
