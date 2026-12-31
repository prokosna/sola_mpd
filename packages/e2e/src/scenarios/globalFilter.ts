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

export async function includesSongsAndShowsCountOverlay(
	session: TargetSession,
): Promise<void> {
	const { page, errors } = session;
	const filterInput = page.getByPlaceholder("Filter songs...");
	const clearButton = page.getByRole("button", { name: "Clear filter" });
	const titleCells = page.locator('.ag-cell[col-id="Title"]');
	const sample1 = page.getByText("Sample 1", { exact: true });
	const sample3 = page.getByText("Sample 3", { exact: true });

	await openSection(page, "All Songs");
	await expect(titleCells).toHaveCount(4, TIMEOUT);
	await expect(page.getByText(/^Showing .* songs$/)).toHaveCount(0);

	try {
		await filterInput.fill("Sample 1");
		await expect(titleCells).toHaveCount(1, TIMEOUT);
		await expect(sample1).toBeVisible();
		await expect(sample3).toHaveCount(0);
		await expect(
			page.getByText("Showing 1 of 4 songs", { exact: true }),
		).toBeVisible(TIMEOUT);

		await filterInput.fill("nonexistent-global-filter-query");
		await expect(titleCells).toHaveCount(0, TIMEOUT);
		await expect(
			page.getByText("Showing 0 of 4 songs", { exact: true }),
		).toBeVisible(TIMEOUT);
		await expect(
			page.locator(".ag-overlay-no-rows-center", {
				hasText: "No songs match the filter.",
			}),
		).toBeVisible(TIMEOUT);

		await clearButton.click();
		await expect(filterInput).toHaveValue("");
		await expect(titleCells).toHaveCount(4, TIMEOUT);
		await expect(sample1).toBeVisible();
		await expect(sample3).toBeVisible();
		await expect(page.getByText(/^Showing .* songs$/)).toHaveCount(0);
		expect(errors).toEqual([]);
	} finally {
		if (await clearButton.isVisible()) {
			await clearButton.click();
		}
	}
}
