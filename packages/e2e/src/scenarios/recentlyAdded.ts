import { expect, type Page } from "@playwright/test";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

function songTitlesInTableOrder(page: Page): Promise<string[]> {
	return page.locator('.ag-cell[col-id="Title"]').allInnerTexts();
}

export async function facetsPanelsAndKeepsSongOrder(
	session: TargetSession,
): Promise<void> {
	const { page, errors } = session;
	const text = (value: string) => page.getByText(value, { exact: true });

	await openSection(page, "Recently Added");
	await expect(text("Sample Album 3")).toBeVisible(TIMEOUT);
	// The fast path (MPD 0.24+) is what this scenario exists to cover; fail
	// loudly instead of silently exercising the slow fallback.
	await expect(page.getByLabel("Slow compatibility mode")).toHaveCount(0);

	await text("Sample Album 1").click();
	await expect(text("Sample 1")).toBeVisible(TIMEOUT);
	// Later panels narrow to the selected album; the selected panel does not.
	await expect(text("Sample Artist 3")).toHaveCount(0, TIMEOUT);
	await expect(text("Sample Composer 3")).toHaveCount(0, TIMEOUT);
	await expect(text("Sample Album 3")).toBeVisible();

	await text("Sample Album 3").click();
	await page.getByText(/^Sample Album 2/).click();
	await expect(page.locator('.ag-cell[col-id="Title"]')).toHaveCount(
		3,
		TIMEOUT,
	);
	// All fixtures share one added day, so the order falls back to path order.
	const pathOrder = [
		"Sample 3",
		"Sample 1",
		expect.stringMatching(/^Sample 2/),
	];
	expect(await songTitlesInTableOrder(page)).toEqual(pathOrder);

	await page.locator('.ag-header-cell[col-id="Title"]').click();
	expect(await songTitlesInTableOrder(page)).toEqual(pathOrder);
	expect(errors).toEqual([]);
}
