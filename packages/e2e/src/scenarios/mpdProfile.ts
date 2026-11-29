import { expect } from "@playwright/test";
import type { TestMpdServer } from "../support/mpd.js";
import type { TargetSession } from "../targets/session.js";

export async function setUpProfile(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page } = session;

	await page.getByLabel("Name").fill("E2E Local MPD");
	await page.getByLabel("Host").fill(mpd.host);
	await page.getByLabel("Port").fill(String(mpd.port));
	await page.getByRole("button", { name: "Test" }).click();

	await expect(page.getByText("Successfully connected!")).toBeVisible({
		timeout: 15_000,
	});
	await page.getByRole("button", { name: "Save" }).click();
}

export async function connectAndBrowse(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;

	await setUpProfile(session, mpd);

	await expect(page.getByText("All Songs")).toBeVisible({ timeout: 15_000 });
	await page.getByText("All Songs").click();

	await expect(page.getByText("Sample 1", { exact: true })).toBeVisible({
		timeout: 15_000,
	});
	await expect(page.getByText("Sample 3", { exact: true })).toBeVisible({
		timeout: 15_000,
	});

	await page.getByText("File Explore").click();
	await expect(page.getByText("sample", { exact: true })).toBeVisible({
		timeout: 15_000,
	});
	expect(errors).toEqual([]);
}

export async function opensIntoHome(session: TargetSession): Promise<void> {
	await expect(session.page.getByText("All Songs")).toBeVisible({
		timeout: 15_000,
	});
	expect(session.errors).toEqual([]);
}
