import { expect } from "@playwright/test";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

export async function filtersAndRestoresSelection(
	session: TargetSession,
): Promise<void> {
	const { page, errors } = session;
	const sample1 = page.getByText("Sample 1", { exact: true });
	const sample3 = page.getByText("Sample 3", { exact: true });

	await openSection(page, "Browser");
	await page.getByText("Sample Genre 1", { exact: true }).click();

	await expect(sample1).toBeVisible(TIMEOUT);
	await expect(sample3).toHaveCount(0);
	await expect(page).toHaveURL(/bsel=/, TIMEOUT);
	const selectedUrl = page.url();

	await session.reload();

	await expect(sample1).toBeVisible(TIMEOUT);
	await expect(sample3).toHaveCount(0);
	await expect(session.page).toHaveURL(selectedUrl, TIMEOUT);
	expect(errors).toEqual([]);
}
