import { expect } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

export async function showsCoverArtOfPlayingSong(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;
	const player = page.getByTestId("player-cover-art");
	const image = player.getByRole("img", { name: "Cover art" });
	const placeholder = player.getByTestId("player-cover-art-placeholder");

	await runMpdCommand(mpd, "stop");
	await runMpdCommand(mpd, "clear");
	// Sample songs last about a second; repeat keeps playback alive long enough to observe.
	await runMpdCommand(mpd, "repeat 1");
	await runMpdCommand(mpd, "single 1");

	try {
		await openSection(page, "Play Queue");

		await runMpdCommand(mpd, 'add "sample/sample1.flac"');
		await runMpdCommand(mpd, 'add "nested/nested2/sample3.flac"');
		await runMpdCommand(mpd, "play 0");

		await expect(image).toHaveJSProperty("naturalWidth", 64, TIMEOUT);
		await expect(image).toHaveAttribute("src", /\/resources\/cover-art/);
		await expect(placeholder).toHaveCount(0);

		await runMpdCommand(mpd, "play 1");

		// The previous image stays until the next request has answered.
		await expect(image).toHaveCount(0, TIMEOUT);
		await expect(placeholder).toBeVisible();
		expect(errors).toEqual([]);
	} finally {
		await runMpdCommand(mpd, "stop");
		await runMpdCommand(mpd, "clear");
		await runMpdCommand(mpd, "repeat 0");
		await runMpdCommand(mpd, "single 0");
	}
}
