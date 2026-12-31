import { describe, expect, it } from "vitest";
import { buildApplicationMenuTemplate } from "./applicationMenu.js";

describe("buildApplicationMenuTemplate", () => {
	it("returns standard app, edit, and window menus on macOS", () => {
		expect(buildApplicationMenuTemplate("darwin")).toEqual([
			{ role: "appMenu" },
			{ role: "editMenu" },
			{ role: "windowMenu" },
		]);
	});

	it.each(["linux", "win32"] as const)(
		"returns undefined on %s so the menu bar stays hidden",
		(platform) => {
			expect(buildApplicationMenuTemplate(platform)).toBeUndefined();
		},
	);
});
