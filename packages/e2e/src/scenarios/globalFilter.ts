import { expect } from "@playwright/test";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

export async function excludesSongsAndClearsFromPill(
	session: TargetSession,
): Promise<void> {
	const { page, errors } = session;
	const sample1 = page.getByText("Sample 1", { exact: true });
	const sample3 = page.getByText("Sample 3", { exact: true });

	await openSection(page, "All Songs");
	await expect(sample1).toBeVisible(TIMEOUT);
	await expect(sample3).toBeVisible(TIMEOUT);

	await page.getByRole("button", { name: "Exclude songs" }).click();
	await page.getByLabel("Exclude songs containing").fill('"Sample 3"');
	await page.keyboard.press("Enter");

	await expect(sample3).toHaveCount(0, TIMEOUT);
	await expect(sample1).toBeVisible();
	await expect(page.getByRole("button", { name: /Sample 3/ })).toBeVisible();

	await page.getByRole("button", { name: "Clear excluded words" }).click();

	await expect(sample3).toBeVisible(TIMEOUT);
	await expect(
		page.getByRole("button", { name: "Exclude songs" }),
	).toBeVisible();
	expect(errors).toEqual([]);
}
