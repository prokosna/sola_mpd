import { expect, type Page } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import { uniqueName } from "../support/unique.js";
import type { TargetSession } from "../targets/session.js";

const TIMEOUT = { timeout: 15_000 };
const ORIGINAL_PROFILE_NAME = "E2E Local MPD";

async function openSettingsTab(page: Page, tabName: string): Promise<void> {
	await page.locator("header button:has(svg.tabler-icon-settings)").click();
	await expect(page).toHaveURL(/\/home\/settings/, TIMEOUT);
	await page.getByRole("tab", { name: tabName, exact: true }).click();
}

export async function persistsSharedCoverArtSetting(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;
	const coverArtSwitch = page.getByRole("switch", {
		name: "Fetch missing covers from the web",
	});

	await runMpdCommand(mpd, "stop");
	await runMpdCommand(mpd, "clear");

	await openSettingsTab(page, "Shared");
	await expect(page).toHaveURL(/\/home\/settings\/shared/, TIMEOUT);
	await expect(coverArtSwitch).toBeEnabled(TIMEOUT);
	await expect(coverArtSwitch).not.toBeChecked(TIMEOUT);

	try {
		await coverArtSwitch.click();
		await expect(coverArtSwitch).toBeChecked(TIMEOUT);

		await session.reload();
		await expect(page).toHaveURL(/\/home\/settings\/shared/, TIMEOUT);
		await expect(coverArtSwitch).toBeEnabled(TIMEOUT);
		await expect(coverArtSwitch).toBeChecked(TIMEOUT);

		await coverArtSwitch.click();
		await expect(coverArtSwitch).not.toBeChecked(TIMEOUT);
		expect(errors).toEqual([]);
	} finally {
		if (
			(await coverArtSwitch.isEnabled()) &&
			(await coverArtSwitch.isChecked())
		) {
			await coverArtSwitch.click();
			await expect(coverArtSwitch).not.toBeChecked(TIMEOUT);
		}
	}
}

export async function switchesAndDeletesMpdProfile(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;
	const secondProfileName = uniqueName("e2e-profile");
	const profileSelect = page.locator("header input.mantine-Select-input");
	const originalRow = page.locator("tr", { hasText: ORIGINAL_PROFILE_NAME });
	const secondRow = page.locator("tr", { hasText: secondProfileName });

	await openSettingsTab(page, "Profiles");
	await expect(page).toHaveURL(/\/home\/settings\/profiles/, TIMEOUT);
	await expect(originalRow).toBeVisible(TIMEOUT);

	try {
		await page
			.getByRole("button", { name: "New Profile", exact: true })
			.click();
		const modal = page.getByRole("dialog", { name: "New MPD Profile" });
		await modal.getByLabel("Name").fill(secondProfileName);
		await modal.getByLabel("Host").fill(mpd.host);
		await modal.getByLabel("Port").fill(String(mpd.port));
		await modal.getByRole("button", { name: "Test", exact: true }).click();
		await expect(modal.getByText("Successfully connected!")).toBeVisible(
			TIMEOUT,
		);
		await modal.getByRole("button", { name: "Save", exact: true }).click();
		await expect(modal).toHaveCount(0, TIMEOUT);
		await expect(secondRow).toBeVisible(TIMEOUT);

		await profileSelect.click();
		await page
			.getByRole("option", { name: secondProfileName, exact: true })
			.click();
		await expect(profileSelect).toHaveValue(
			new RegExp(`^${secondProfileName}`),
			TIMEOUT,
		);
		await expect(
			secondRow.getByText("This device", { exact: true }),
		).toBeVisible(TIMEOUT);
		await expect(
			originalRow.getByText("This device", { exact: true }),
		).toHaveCount(0);

		await profileSelect.click();
		await page
			.getByRole("option", { name: ORIGINAL_PROFILE_NAME, exact: true })
			.click();
		await expect(profileSelect).toHaveValue(
			new RegExp(`^${ORIGINAL_PROFILE_NAME}`),
			TIMEOUT,
		);
		await expect(
			originalRow.getByText("This device", { exact: true }),
		).toBeVisible(TIMEOUT);
		await expect(
			secondRow.getByText("This device", { exact: true }),
		).toHaveCount(0);

		await secondRow
			.getByRole("button", { name: "Remove", exact: true })
			.click();
		await expect(secondRow).toHaveCount(0, TIMEOUT);
		expect(errors).toEqual([]);
	} finally {
		if ((await secondRow.count()) > 0) {
			if (
				(await originalRow
					.getByText("This device", { exact: true })
					.count()) === 0
			) {
				await profileSelect.click();
				await page
					.getByRole("option", { name: ORIGINAL_PROFILE_NAME, exact: true })
					.click();
			}
			await secondRow
				.getByRole("button", { name: "Remove", exact: true })
				.click();
			await expect(secondRow).toHaveCount(0, TIMEOUT);
		}
	}
}

export async function showsAboutVersion(session: TargetSession): Promise<void> {
	const { page, errors } = session;

	await openSettingsTab(page, "About");
	await expect(page).toHaveURL(/\/home\/settings\/about/, TIMEOUT);
	const aboutPanel = page.getByRole("tabpanel", { name: "About" });
	await expect(aboutPanel.getByText("Sola MPD", { exact: true })).toBeVisible(
		TIMEOUT,
	);
	await expect(
		aboutPanel.getByText(/^Version \d+\.\d+\.\d+(?:[-+].+)?$/),
	).toBeVisible(TIMEOUT);
	expect(errors).toEqual([]);
}
