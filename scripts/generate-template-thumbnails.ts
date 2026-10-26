import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { seedTemplates } from "../prisma/seedDatas/cv-template";
import { CV_PAGE_HEIGHT, CV_PAGE_WIDTH } from "../src/features/cv-editor/utils/cvPage";
import { demoProfileIdForTemplate } from "../src/features/models-list/demoProfiles/templateAssociation";

const OUT_DIR = resolve("public/assets/img");
/** Largeur finale (la hauteur suit le ratio de la page CV). */
const THUMB_WIDTH = 600;
/** Délai max pour que la page signale `data-pdf-ready="true"` (polices + pagination). */
const READY_TIMEOUT_MS = 30_000;

const CHROME_CANDIDATES = [
	process.env.CHROME_PATH,
	"C:/Program Files/Google/Chrome/Application/chrome.exe",
	"C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
	"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
	"/usr/bin/google-chrome",
	"/usr/bin/chromium",
	"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

function arg(name: string): string | undefined {
	const prefix = `--${name}=`;
	return process.argv.find((a) => a.startsWith(prefix))?.slice(prefix.length);
}

function findChrome(): string {
	const found = CHROME_CANDIDATES.find((p): p is string => !!p && existsSync(p));
	if (!found) {
		throw new Error("Chrome/Edge introuvable : définir CHROME_PATH (chemin de l’exécutable).");
	}
	return found;
}

async function main() {
	const base = (arg("base") ?? "http://localhost:3001").replace(/\/$/, "");
	const only = arg("only")
		?.split(",")
		.map((n) => n.trim().toLowerCase());
	const names = seedTemplates
		.map((t) => t.name)
		.filter((n) => !only || only.includes(n.toLowerCase()));
	if (names.length === 0) throw new Error("Aucun template à capturer (vérifier --only).");

	const probe = await fetch(`${base}/render/vignette/${(names[0] ?? "").toLowerCase()}`).catch(
		() => null,
	);
	if (!probe?.ok) {
		throw new Error(
			`Serveur injoignable ou page vignette absente (${base}) — lancer \`npm run dev\` d’abord.`,
		);
	}

	await mkdir(OUT_DIR, { recursive: true });
	const browser = await chromium.launch({ executablePath: findChrome(), headless: true });
	const context = await browser.newContext({
		viewport: { width: CV_PAGE_WIDTH, height: CV_PAGE_HEIGHT },
		deviceScaleFactor: 1,
	});

	const failures: string[] = [];
	try {
		for (const [i, name] of names.entries()) {
			const profileId = demoProfileIdForTemplate(name);
			process.stdout.write(`[${i + 1}/${names.length}] ${name} (${profileId})… `);
			const page = await context.newPage();
			try {
				await page.goto(`${base}/render/vignette/${name.toLowerCase()}`, {
					waitUntil: "networkidle",
				});
				// Même signal que le PDF : polices chargées et pagination stable.
				await page.waitForSelector('main[data-pdf-ready="true"]', { timeout: READY_TIMEOUT_MS });
				// Toutes les images (photo) doivent être décodées avant la capture.
				await page.evaluate(() =>
					Promise.all(
						Array.from(document.images).map((img) => (img.complete ? null : img.decode())),
					),
				);
				const raw = await page.locator(".cv-page-document").first().screenshot({ type: "png" });

				const png = await sharp(raw)
					.resize({ width: THUMB_WIDTH })
					.png({ compressionLevel: 9, palette: true, quality: 90 })
					.toBuffer();
				await writeFile(resolve(OUT_DIR, `${name}.png`), png);
				console.log(`ok (${Math.round(png.length / 1024)} Ko)`);
			} catch (err) {
				failures.push(name);
				console.log(`ÉCHEC — ${err instanceof Error ? err.message.split("\n")[0] : err}`);
			} finally {
				await page.close();
			}
		}
	} finally {
		await browser.close();
	}

	console.log(
		failures.length
			? `Terminé avec ${failures.length} échec(s) : ${failures.join(", ")}`
			: `Terminé — ${names.length} vignette(s) dans ${OUT_DIR}`,
	);
	if (failures.length) process.exitCode = 1;
}

main().catch((err) => {
	console.error("thumbnails failed:", err instanceof Error ? err.message : err);
	process.exitCode = 1;
});
