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

function selectedBrowserValues(url: string): string[] {
	const raw = new URL(url).searchParams.get("bsel");
	if (raw === null) return [];
	return (JSON.parse(raw) as [number, string[]][]).flatMap(
		([, values]) => values,
	);
}

export async function reflectsDatabaseUpdatesOnLibraryPages(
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
	const addedName = uniqueName("e2e-added");
	const addedFolder = page.getByText(addedName, { exact: true });

	// Every page loads its data before the update, so the assertions below can
	// only pass if the update reaches pages that are not on screen.
	await openSection(page, "All Songs");
	await expect(page).toHaveURL(/all_songs/, TIMEOUT);
	await expect(titleCells).toHaveCount(4, TIMEOUT);

	await openSection(page, "File Explore");
	await expect(page).toHaveURL(/file_explore/, TIMEOUT);
	await page.getByText("sample", { exact: true }).click();
	await expect(titleCells).toHaveCount(2, TIMEOUT);

	await openSection(page, "Browser");
	await expect(page).toHaveURL(/browser/, TIMEOUT);
	// A selection restored from an earlier scenario would already show one
	// song, so start empty to make the count prove that this load finished.
	// The remembered selection is restored once, by effects after the first
	// render; retry until only the album is selected.
	const clearSelection = page.getByRole("button", { name: "Clear selection" });
	const album1 = page
		.getByTestId("Album")
		.getByText("Sample Album 1", { exact: true });
	await expect(async () => {
		if (await clearSelection.isVisible()) {
			await clearSelection.click();
		}
		await expect(titleCells).toHaveCount(0, { timeout: 1_000 });
		await album1.click();
		await expect
			.poll(() => selectedBrowserValues(page.url()), { timeout: 2_000 })
			.toEqual(["Sample Album 1"]);
	}).toPass(TIMEOUT);
	await expect(titleCells).toHaveCount(1, TIMEOUT);

	const source = path.join(musicDir, "sample", "sample1.flac");
	const addedDir = path.join(musicDir, addedName);
	const addedToSelectedFolder = path.join(
		musicDir,
		"sample",
		`${addedName}.flac`,
	);
	fs.mkdirSync(addedDir);
	try {
		fs.copyFileSync(source, path.join(addedDir, "copy.flac"));
		fs.copyFileSync(source, addedToSelectedFolder);
		await runMpdCommand(mpd, "update");
		await expect(titleCells).toHaveCount(3, TIMEOUT);

		await openSection(page, "All Songs");
		await expect(titleCells).toHaveCount(6, TIMEOUT);

		await openSection(page, "File Explore");
		await expect(addedFolder).toBeVisible(TIMEOUT);
		await expect(titleCells).toHaveCount(3, TIMEOUT);
	} finally {
		fs.rmSync(addedDir, { recursive: true, force: true });
		fs.rmSync(addedToSelectedFolder, { force: true });
		await runMpdCommand(mpd, "update");
	}
	await expect(addedFolder).toHaveCount(0, TIMEOUT);
	await expect(titleCells).toHaveCount(2, TIMEOUT);
	await openSection(page, "All Songs");
	await expect(titleCells).toHaveCount(4, TIMEOUT);
	expect(errors).toEqual([]);
}
