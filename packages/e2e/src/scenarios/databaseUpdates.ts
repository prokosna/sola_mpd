import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import { uniqueName } from "../support/unique.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

export async function reflectsDatabaseUpdates(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { musicDir } = mpd;
	test.skip(
		musicDir === undefined,
		"MPD music directory is not writable from the test; set SOLA_E2E_MPD_MUSIC_DIR",
	);
	if (musicDir === undefined) return;
	const { page, errors } = session;
	const titleCells = page.locator('.ag-cell[col-id="Title"]');

	await openSection(page, "Recently Added");
	await expect(page).toHaveURL(/recently_added/, TIMEOUT);
	await page
		.getByTestId("Album")
		.getByText("Sample Album 1", { exact: true })
		.click();
	await expect(titleCells).toHaveCount(1, TIMEOUT);

	const addedDir = path.join(musicDir, uniqueName("e2e-added"));
	fs.mkdirSync(addedDir);
	try {
		fs.copyFileSync(
			path.join(musicDir, "sample", "sample1.flac"),
			path.join(addedDir, "copy.flac"),
		);
		await runMpdCommand(mpd, "update");
		await expect(titleCells).toHaveCount(2, TIMEOUT);
	} finally {
		fs.rmSync(addedDir, { recursive: true, force: true });
		await runMpdCommand(mpd, "update");
	}
	await expect(titleCells).toHaveCount(1, TIMEOUT);
	expect(errors).toEqual([]);
}
