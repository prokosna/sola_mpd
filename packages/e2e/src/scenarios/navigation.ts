import type { Page } from "@playwright/test";

/** Toasts echo section names, so match the side navigation link only. */
export async function openSection(page: Page, name: string): Promise<void> {
	await page
		.locator(".mantine-NavLink-label")
		.getByText(name, { exact: true })
		.click();
}
