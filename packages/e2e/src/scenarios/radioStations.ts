import { expect } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import { startPlaylistServer } from "../support/playlistServer.js";
import { uniqueName } from "../support/unique.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

function ignoreMissingPlaylist(): void {}

const TIMEOUT = { timeout: 15_000 };
const COMPACT_SIZE = { width: 400, height: 800 };

export async function managesAndQueuesRadioStation(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;
	const name = uniqueName("e2e-station");
	const renamed = `${name}-renamed`;
	const playlist = uniqueName("e2e-station-playlist");
	const originalSize = await page.evaluate(() => ({
		width: window.innerWidth,
		height: window.innerHeight,
	}));

	await runMpdCommand(mpd, "stop");
	await runMpdCommand(mpd, "clear");
	const playlistServer = await startPlaylistServer();

	try {
		await openSection(page, "Radio");
		await page.getByRole("button", { name: "Add station" }).click();
		await page.getByLabel("Name").fill(name);
		await page.getByLabel("URL").fill(playlistServer.url);
		await page.getByRole("button", { name: "Save" }).click();
		await expect(page.getByText(name, { exact: true })).toBeVisible(TIMEOUT);

		await page
			.getByRole("button", { name: `More actions for ${name}` })
			.click();
		await page.getByRole("menuitem", { name: "Edit" }).click();
		await page.getByLabel("Name").fill(renamed);
		await page.getByRole("button", { name: "Save" }).click();
		await expect(page.getByText(renamed, { exact: true })).toBeVisible(TIMEOUT);

		await page.getByRole("button", { name: `Add ${renamed} to queue` }).click();
		await expect(page.getByText("Added station to queue")).toBeVisible(TIMEOUT);

		await openSection(page, "Play Queue");
		await page.setViewportSize(COMPACT_SIZE);
		await expect(
			page.getByRole("gridcell").getByText(renamed, { exact: true }),
		).toBeVisible(TIMEOUT);
		await page.setViewportSize(originalSize);
		await expect(page.locator('.ag-row [col-id="Title"]')).toHaveCount(1);

		// The only queued row; a stored playlist keeps just its URI.
		await page.locator('.ag-row [col-id="Title"]').click({ button: "right" });
		await page.getByText("Add to Playlist", { exact: true }).click();
		await page.getByLabel("Create a new playlist").check();
		await page.getByLabel("Playlist name").fill(playlist);
		await page.getByRole("button", { name: "Add", exact: true }).click();

		await openSection(page, "Playlist");
		await page.getByText(playlist, { exact: true }).click();
		await expect(
			page.getByRole("gridcell").getByText(renamed, { exact: true }),
		).toBeVisible(TIMEOUT);

		await openSection(page, "Radio");
		await page
			.getByRole("button", { name: `More actions for ${renamed}` })
			.click();
		await page.getByRole("menuitem", { name: "Delete" }).click();
		await page
			.getByRole("dialog")
			.getByRole("button", { name: "Delete" })
			.click();
		await expect(page.getByText(renamed, { exact: true })).toHaveCount(0);
		expect(errors).toEqual([]);
	} finally {
		try {
			await page.setViewportSize(originalSize);
			await runMpdCommand(mpd, "clear");
			await runMpdCommand(mpd, `rm "${playlist}"`).catch(ignoreMissingPlaylist);
		} finally {
			await playlistServer.stop();
		}
	}
}
