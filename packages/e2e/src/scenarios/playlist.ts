import { expect } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import { uniqueName } from "../support/unique.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

function ignoreMissingPlaylist(): void {}

const TIMEOUT = { timeout: 15_000 };

export async function createsAndDeletesPlaylist(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const name = uniqueName("e2e-playlist");
	const { page, errors } = session;
	const entry = page.getByText(name, { exact: true });

	try {
		await openSection(page, "All Songs");
		await page
			.getByText("Sample 3", { exact: true })
			.click({ button: "right" });
		await page.getByText("Add to Playlist", { exact: true }).click();

		await page.getByLabel("Create a new playlist").check();
		await page.getByLabel("Playlist name").fill(name);
		await page.getByRole("button", { name: "Add", exact: true }).click();

		await openSection(page, "Playlist");
		await expect(entry).toBeVisible(TIMEOUT);
		await entry.click();
		await expect(page.getByText("Sample 3", { exact: true })).toBeVisible(
			TIMEOUT,
		);

		await entry.click({ button: "right" });
		await page.getByText("Delete", { exact: true }).click();
		await expect(entry).toHaveCount(0);
		expect(errors).toEqual([]);
	} finally {
		// MPD answers ACK when the UI already deleted the playlist; that is the expected case.
		await runMpdCommand(mpd, `rm "${name}"`).catch(ignoreMissingPlaylist);
	}
}
