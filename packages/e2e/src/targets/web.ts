import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import { getFreePort } from "../support/freePort.js";
import { repoRoot } from "../support/paths.js";
import type { TargetSession } from "./session.js";

const backendPackageDir = path.join(repoRoot, "packages", "backend");
const backendDist = path.join(backendPackageDir, "dist");
const frontendDist = path.join(repoRoot, "packages", "frontend", "dist");

/**
 * Lays out the built backend and frontend like the Docker image, but under the
 * temp dir: express's sendFile answers 404 for any path with a dot-directory
 * (such as a `.claude` worktree), and the repo's build output stays untouched.
 */
function installBackend(workDir: string): string {
	if (!fs.existsSync(path.join(frontendDist, "index.html"))) {
		throw new Error(
			"packages/frontend/dist is missing; run `pnpm build` first",
		);
	}
	const appDir = path.join(workDir, "app");
	fs.mkdirSync(appDir, { recursive: true });
	fs.copyFileSync(
		path.join(backendDist, "index.mjs"),
		path.join(appDir, "index.mjs"),
	);
	fs.cpSync(frontendDist, path.join(appDir, "public"), { recursive: true });
	fs.symlinkSync(
		path.join(backendPackageDir, "node_modules"),
		path.join(appDir, "node_modules"),
		"dir",
	);
	return path.join(appDir, "index.mjs");
}

type Backend = { url: string; stop: () => Promise<void> };

async function startBackend(entry: string, cwd: string): Promise<Backend> {
	const port = await getFreePort();
	const child: ChildProcess = spawn(process.execPath, [entry], {
		cwd,
		env: { ...process.env, PORT: String(port) },
		stdio: ["ignore", "pipe", "pipe"],
	});
	let output = "";
	child.stdout?.on("data", (c: Buffer) => {
		output += c.toString("utf-8");
	});
	child.stderr?.on("data", (c: Buffer) => {
		output += c.toString("utf-8");
	});

	const stop = async () => {
		if (child.exitCode !== null) return;
		child.kill("SIGTERM");
		await new Promise<void>((resolve) => {
			const timer = setTimeout(() => {
				child.kill("SIGKILL");
				resolve();
			}, 3000);
			child.once("exit", () => {
				clearTimeout(timer);
				resolve();
			});
		});
	};

	const url = `http://127.0.0.1:${port}/`;
	const deadline = Date.now() + 20_000;
	while (Date.now() < deadline) {
		if (child.exitCode !== null) {
			throw new Error(`Backend exited early:\n${output}`);
		}
		try {
			const res = await fetch(url);
			if (res.ok) return { url, stop };
		} catch {
			// Backend is still starting.
		}
		await new Promise((resolve) => setTimeout(resolve, 100));
	}
	await stop();
	throw new Error(`Timed out waiting for backend\n${output}`);
}

async function openPage(
	browser: Browser,
	url: string,
): Promise<{ page: Page; errors: string[] }> {
	const page = await (await browser.newContext()).newPage();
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
	await page.goto(url);
	await page.waitForLoadState("domcontentloaded");
	return { page, errors };
}

export async function launchWebApp(): Promise<TargetSession> {
	const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sola-mpd-e2e-web-"));
	const entry = installBackend(workDir);
	const browser = await chromium.launch();
	let backend = await startBackend(entry, workDir);
	let current = await openPage(browser, backend.url);

	return {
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
			await current.page.context().close();
			await backend.stop();
			backend = await startBackend(entry, workDir);
			current = await openPage(browser, backend.url);
		},
		close: async () => {
			await browser.close();
			await backend.stop();
			fs.rmSync(workDir, { recursive: true, force: true });
		},
	};
}
