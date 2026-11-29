import { type ChildProcess, spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { type Browser, chromium, type Page } from "@playwright/test";
import { getFreePort } from "../support/freePort.js";
import { repoRoot } from "../support/paths.js";
import type { TargetSession } from "./session.js";

const backendDist = path.join(repoRoot, "packages", "backend", "dist");
const frontendDist = path.join(repoRoot, "packages", "frontend", "dist");

/** Mirrors the Docker image: the backend serves the built frontend from dist/public. */
function provideFrontend(): void {
	const source = path.join(frontendDist, "index.html");
	const publicDir = path.join(backendDist, "public");
	if (!fs.existsSync(source)) {
		throw new Error(
			"packages/frontend/dist is missing; run `pnpm build` first",
		);
	}
	fs.rmSync(publicDir, { recursive: true, force: true });
	fs.cpSync(frontendDist, publicDir, { recursive: true });
}

type Backend = { url: string; stop: () => Promise<void> };

async function startBackend(cwd: string): Promise<Backend> {
	const port = await getFreePort();
	const child: ChildProcess = spawn(
		process.execPath,
		[path.join(backendDist, "index.mjs")],
		{
			cwd,
			env: { ...process.env, PORT: String(port) },
			stdio: ["ignore", "pipe", "pipe"],
		},
	);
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
	provideFrontend();
	const workDir = fs.mkdtempSync(path.join(os.tmpdir(), "sola-mpd-e2e-web-"));
	let browser: Browser | undefined;
	let backend: Backend | undefined;
	let current: { page: Page; errors: string[] };
	try {
		browser = await chromium.launch();
		backend = await startBackend(workDir);
		current = await openPage(browser, backend.url);
	} catch (err) {
		await browser?.close();
		await backend?.stop();
		fs.rmSync(workDir, { recursive: true, force: true });
		throw err;
	}
	const launchedBrowser = browser;
	let runningBackend = backend;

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
			await runningBackend.stop();
			runningBackend = await startBackend(workDir);
			current = await openPage(launchedBrowser, runningBackend.url);
		},
		close: async () => {
			await launchedBrowser.close();
			await runningBackend.stop();
			fs.rmSync(workDir, { recursive: true, force: true });
		},
	};
}
