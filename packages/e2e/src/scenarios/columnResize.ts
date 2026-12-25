import { expect, type Locator, type Page } from "@playwright/test";
import { runMpdCommand, type TestMpdServer } from "../support/mpd.js";
import type { TargetSession } from "../targets/session.js";
import { openSection } from "./navigation.js";

const TIMEOUT = { timeout: 15_000 };
const SCROLL_TOP = 600;

async function dragResizeHandle(
	page: Page,
	header: Locator,
	distance: number,
): Promise<void> {
	const box = await header.locator(".ag-header-cell-resize").boundingBox();
	if (box === null) throw new Error("Resize handle is not visible");
	const x = box.x + box.width / 2;
	const y = box.y + box.height / 2;

	await page.mouse.move(x, y);
	await page.mouse.down();
	for (let step = 1; step <= 10; step++) {
		await page.mouse.move(x + (distance * step) / 10, y);
		// The browser auto-scrolls per frame while the button is held.
		await page.evaluate(
			() => new Promise((resolve) => setTimeout(resolve, 30)),
		);
	}
	await page.mouse.up();
}

/**
 * The first time the table scrolls, its columns shrink to make room for the
 * scrollbar, before or after it shows. Overlay scrollbars take no room.
 */
async function columnsFitBesideScrollbar(page: Page): Promise<void> {
	await expect(page.locator(".ag-body-vertical-scroll")).toBeVisible(TIMEOUT);
	await expect
		.poll(
			() =>
				page.evaluate(() => {
					const rect = (selector: string) =>
						document.querySelector(selector)?.getBoundingClientRect();
					const available =
						rect(".ag-body-vertical-scroll:not(.ag-scrollbar-invisible)")
							?.left ?? rect(".ag-grid-viewport")?.right;
					const cells = [...document.querySelectorAll(".ag-header-cell")];
					const used = Math.max(
						...cells.map((cell) => cell.getBoundingClientRect().right),
					);
					return used - (available ?? 0);
				}),
			TIMEOUT,
		)
		.toBeLessThanOrEqual(1);
}

export async function resizesColumnWithoutScrolling(
	session: TargetSession,
	mpd: TestMpdServer,
): Promise<void> {
	const { page, errors } = session;

	await runMpdCommand(mpd, "clear");
	for (let i = 0; i < 40; i++) {
		await runMpdCommand(mpd, 'add ""');
	}

	try {
		await openSection(page, "Play Queue");
		const viewport = page.locator(".ag-grid-viewport");
		const header = page.locator('.ag-header-cell[col-id="Title"]');
		const width = async () => (await header.boundingBox())?.width ?? 0;
		const scrollPosition = () =>
			viewport.evaluate((element) => ({
				left: element.scrollLeft,
				top: element.scrollTop,
			}));
		await expect
			.poll(() => viewport.evaluate((element) => element.scrollHeight), TIMEOUT)
			.toBeGreaterThan(SCROLL_TOP * 3);
		await columnsFitBesideScrollbar(page);

		for (const distance of [40, -40]) {
			await viewport.evaluate((element, top) => {
				element.scrollTop = top;
			}, SCROLL_TOP);
			const before = await width();

			await dragResizeHandle(page, header, distance);

			// Flex redistribution after the resize can shift the width by a pixel.
			await expect
				.poll(
					async () => Math.abs((await width()) - before - distance),
					TIMEOUT,
				)
				.toBeLessThanOrEqual(2);
			expect(await scrollPosition()).toEqual({ left: 0, top: SCROLL_TOP });
		}
		expect(errors).toEqual([]);
	} finally {
		await runMpdCommand(mpd, "clear");
	}
}
