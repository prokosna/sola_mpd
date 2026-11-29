import { expect } from "@playwright/test";
import { uniqueName } from "../support/unique.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };

export async function searchesAndSavesQuery(
	session: TargetSession,
): Promise<void> {
	const name = uniqueName("e2e-search");
	const { page } = session;
	const savedEntry = () => session.page.getByText(name, { exact: true });

	await openSection(page, "Search");
	await page.locator('input[data-path="name"]').fill(name);
	await page
		.locator('input[data-path="queries.0.conditions.0.value"]')
		.fill("Sample 1");

	await page.getByRole("button", { name: "Search" }).click();
	await expect(page.getByText("Sample 1", { exact: true })).toBeVisible(
		TIMEOUT,
	);
	await expect(page.getByText("Sample 3", { exact: true })).toHaveCount(0);

	await page.getByRole("button", { name: "Save" }).click();
	await expect(savedEntry()).toBeVisible(TIMEOUT);

	await session.reload();
	await expect(savedEntry()).toBeVisible(TIMEOUT);

	await savedEntry().click({ button: "right" });
	await session.page.getByText("Delete", { exact: true }).click();
	await expect(savedEntry()).toHaveCount(0);
	expect(session.errors).toEqual([]);
}
