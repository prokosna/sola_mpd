import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import {
	_electron,
	type ElectronApplication,
	type Page,
} from "@playwright/test";
import { desktopPackageDir, repoRoot } from "../support/paths.js";
import type { TargetSession } from "./session.js";

export type DesktopSession = TargetSession & {
	readonly electronApp: ElectronApplication;
};

type Launched = {
	electronApp: ElectronApplication;
	page: Page;
	errors: string[];
};

function resolveExecutablePath(
	rawPath: string | undefined,
): string | undefined {
	if (!rawPath) return undefined;
	const fromCwd = path.resolve(rawPath);
	if (fs.existsSync(fromCwd)) return fromCwd;
	const fromRepoRoot = path.resolve(repoRoot, rawPath);
	if (fs.existsSync(fromRepoRoot)) return fromRepoRoot;
	return fromCwd;
}

function resolveLaunchTarget(): {
	executablePath: string;
	entryArgs: string[];
} {
	const packaged = resolveExecutablePath(process.env.SOLA_E2E_EXECUTABLE_PATH);
	if (packaged !== undefined) {
		return { executablePath: packaged, entryArgs: [] };
	}
	// electron lives in the desktop package's node_modules, not this one's.
	const requireFromDesktop = createRequire(
		path.join(desktopPackageDir, "package.json"),
	);
	return {
		executablePath: requireFromDesktop("electron") as string,
		entryArgs: [path.join(desktopPackageDir, "dist", "main", "index.mjs")],
	};
}

async function launch(userDataDir: string): Promise<Launched> {
	const { executablePath, entryArgs } = resolveLaunchTarget();
	const baseArgs = process.platform === "linux" ? ["--no-sandbox"] : [];

	const electronApp = await _electron.launch({
		executablePath,
		args: [...baseArgs, ...entryArgs],
		env: { ...process.env, SOLA_USER_DATA_DIR: userDataDir },
	});
	const page = await electronApp.firstWindow();
	const errors: string[] = [];

	page.on("pageerror", (err) => {
		errors.push(`pageerror: ${err.message}`);
	});
	page.on("console", (msg) => {
		if (msg.type() === "error") {
			errors.push(`console.error: ${msg.text()}`);
		}
	});
	page.on("crash", () => {
		errors.push("renderer crashed");
	});

	await page.waitForLoadState("domcontentloaded");

	return { electronApp, page, errors };
}

export async function launchDesktopApp(
	userDataDir: string,
): Promise<DesktopSession> {
	let current = await launch(userDataDir);

	return {
		get electronApp() {
			return current.electronApp;
		},
		get page() {
			return current.page;
		},
		get errors() {
			return current.errors;
		},
		reload: async () => {
			await current.page.reload();
			await current.page.waitForLoadState("domcontentloaded");
		},
		restart: async () => {
			await current.electronApp.close();
			current = await launch(userDataDir);
		},
		close: async () => {
			await current.electronApp.close();
		},
	};
}
