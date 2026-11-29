import { expect } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

export async function queuesAndPlaysSong(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;
	const song = page.getByText("Sample 1", { exact: true });

	await runMpdCommand(mpd, "stop");
	await runMpdCommand(mpd, "clear");
	// Sample songs last about a second; repeat keeps playback alive long enough to observe.
	await runMpdCommand(mpd, "repeat 1");
	await runMpdCommand(mpd, "single 1");

	try {
		await openSection(page, "All Songs");
		await song.click({ button: "right" });
		await page.getByText("Add", { exact: true }).click();

		await openSection(page, "Play Queue");
		await expect(song).toBeVisible(TIMEOUT);

		await song.dblclick();
		await expect(page.getByRole("button", { name: "Pause" })).toBeVisible(
			TIMEOUT,
		);
		// One in the queue table, one in the player.
		await expect(song).toHaveCount(2);

		await page.getByRole("button", { name: "Pause" }).click();
		await expect(page.getByRole("button", { name: "Resume" })).toBeVisible(
			TIMEOUT,
		);
		expect(errors).toEqual([]);
	} finally {
		await runMpdCommand(mpd, "stop");
		await runMpdCommand(mpd, "clear");
		await runMpdCommand(mpd, "repeat 0");
		await runMpdCommand(mpd, "single 0");
	}
}
