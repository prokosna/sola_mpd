import { expect } from "@playwright/test";
import type { TargetSession } from "../targets/session.js";

export async function bootsToLanding(session: TargetSession): Promise<void> {
	const { page, errors } = session;

	expect(await page.title()).toBe("Sola MPD");
	await expect(page.locator("#root")).toBeAttached();

	// Clean persisted state has no MPD profile yet, so the landing form must render.
	await expect(page.getByText("MPD Server Information")).toBeVisible({
		timeout: 15_000,
	});
	expect(errors).toEqual([]);
}
