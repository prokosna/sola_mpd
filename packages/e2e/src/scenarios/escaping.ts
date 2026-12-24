import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import { uniqueName } from "../support/unique.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };
// The tags of mpd/music/escaping/tags.flac.
const TITLE = `Don't "Quote" Back\\Slash\\`;
// Created at runtime: Windows checkouts cannot hold these names.
const FILE_NAMES = [
	"back\\slash.flac",
	'quo"te.flac',
	"apo'strophe.flac",
	"trailing\\.flac",
];

export async function findsAndQueuesSongsNeedingEscaping(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { musicDir } = mpd;
	test.skip(
		musicDir === undefined || process.platform === "win32",
		"Needs a writable MPD music directory on a filesystem that allows these names",
	);
	if (musicDir === undefined) return;
	const { page, errors } = session;
	const titles = page
		.locator('.ag-cell[col-id="Title"]')
		.getByText(TITLE, { exact: true });
	const expectedCount = FILE_NAMES.length + 1;

	const addedDir = path.join(musicDir, `${uniqueName("e2e")} "q" \\ 'a'`);
	fs.mkdirSync(addedDir);
	try {
		for (const fileName of FILE_NAMES) {
			fs.copyFileSync(
				path.join(musicDir, "escaping", "tags.flac"),
				path.join(addedDir, fileName),
			);
		}
		await runMpdCommand(mpd, "update");
		await runMpdCommand(mpd, "clear");

		await openSection(page, "Search");
		await page.locator('input[data-path="name"]').fill(uniqueName("e2e"));
		await page
			.locator('input[data-path="queries.0.conditions.0.value"]')
			.fill(TITLE);
		// The update runs in the background, so search until it has finished.
		await expect(async () => {
			await page.getByRole("button", { name: "Search" }).click();
			await expect(titles).toHaveCount(expectedCount, { timeout: 2_000 });
		}).toPass(TIMEOUT);

		await titles.first().click();
		await titles.last().click({ modifiers: ["Shift"] });
		await titles.last().click({ button: "right" });
		await page.getByText("Add", { exact: true }).click();

		await openSection(page, "Play Queue");
		await expect(titles).toHaveCount(expectedCount, TIMEOUT);
		expect(errors).toEqual([]);
	} finally {
		fs.rmSync(addedDir, { recursive: true, force: true });
		await runMpdCommand(mpd, "clear");
		await runMpdCommand(mpd, "update");
	}
	// The update runs in the background; leave the library as it was found.
	await openSection(page, "All Songs");
	await expect(page.locator('.ag-cell[col-id="Title"]')).toHaveCount(
		4,
		TIMEOUT,
	);
}
