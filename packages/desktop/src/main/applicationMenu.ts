import type { MenuItemConstructorOptions } from "electron";

export function buildApplicationMenuTemplate(
	platform: NodeJS.Platform,
): MenuItemConstructorOptions[] | undefined {
	if (platform === "darwin") {
		return [{ role: "appMenu" }, { role: "editMenu" }, { role: "windowMenu" }];
	}
	return undefined;
}
