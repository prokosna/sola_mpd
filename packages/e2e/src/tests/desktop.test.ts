import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { bootsToLanding } from "../scenarios/boot.js";
import { connectAndBrowse, opensIntoHome } from "../scenarios/mpdProfile.js";
import { startTestMpdServer, type TestMpdServer } from "../support/mpd.js";
import { type DesktopSession, launchDesktopApp } from "../targets/desktop.js";

test.describe
	.serial("Desktop app E2E", () => {
		let userDataDir: string;
		let session: DesktopSession | undefined;
		let mpdServer: TestMpdServer | undefined;

		test.beforeAll(async () => {
			userDataDir = fs.mkdtempSync(
				path.join(os.tmpdir(), "sola-mpd-e2e-userdata-"),
			);
			mpdServer = await startTestMpdServer();
			session = await launchDesktopApp(userDataDir);
		});

		test.afterAll(async () => {
			if (session !== undefined) {
				await session.close();
				session = undefined;
			}
			if (mpdServer !== undefined) {
				await mpdServer.stop();
				mpdServer = undefined;
			}
			if (userDataDir) {
				fs.rmSync(userDataDir, { recursive: true, force: true });
			}
		});

		test("boots cleanly with IPC bridge, channel allowlist, and Landing page", async () => {
			if (session === undefined) throw new Error("Session not initialized");

			const bridgeCheck = await session.electronApp.evaluate(
				({ BrowserWindow }) => {
					const win = BrowserWindow.getAllWindows()[0];
					if (win === undefined)
						return { ok: false, methods: [], rejected: false };
					return win.webContents.executeJavaScript(`(async () => {
				const bridge = window.__SOLA_IPC_BRIDGE__;
				if (bridge == null) return { ok: false, methods: [], rejected: false };
				let rejected = false;
				try {
					await bridge.invoke("unauthorized_channel", new Uint8Array());
				} catch {
					rejected = true;
				}
				return { ok: true, methods: Object.keys(bridge), rejected };
			})()`);
				},
			);
			expect(bridgeCheck.ok).toBe(true);
			expect(bridgeCheck.methods).toEqual(
				expect.arrayContaining(["invoke", "on", "off"]),
			);
			expect(bridgeCheck.rejected).toBe(true);

			await bootsToLanding(session);
		});

		test("connects to real MPD via IPC, lists sample songs, navigates, and persists state across restart", async () => {
			test.skip(
				mpdServer === undefined,
				"mpd binary not installed; skipping real MPD E2E test",
			);
			if (session === undefined || mpdServer === undefined) {
				throw new Error("Session or MPD server not initialized");
			}

			await connectAndBrowse(session, mpdServer);

			await session.close();
			session = undefined;

			expect(fs.existsSync(path.join(userDataDir, "window-state.json"))).toBe(
				true,
			);

			session = await launchDesktopApp(userDataDir);
			await opensIntoHome(session);
		});
	});
