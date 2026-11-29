import { test } from "@playwright/test";
import { bootsToLanding } from "../scenarios/boot.js";
import { connectAndBrowse, opensIntoHome } from "../scenarios/mpdProfile.js";
import { startTestMpdServer, type TestMpdServer } from "../support/mpd.js";
import type { TargetSession } from "../targets/session.js";
import { launchWebApp } from "../targets/web.js";

test.describe
	.serial("Web app E2E", () => {
		let session: TargetSession | undefined;
		let mpdServer: TestMpdServer | undefined;

		test.beforeAll(async () => {
			mpdServer = await startTestMpdServer();
			session = await launchWebApp();
		});

		test.afterAll(async () => {
			await session?.close();
			session = undefined;
			await mpdServer?.stop();
			mpdServer = undefined;
		});

		test("boots cleanly to the Landing page", async () => {
			if (session === undefined) throw new Error("Session not initialized");
			await bootsToLanding(session);
		});

		test("connects to real MPD, lists sample songs, navigates, and persists state across restart", async () => {
			test.skip(
				mpdServer === undefined,
				"mpd binary not installed; skipping real MPD E2E test",
			);
			if (session === undefined || mpdServer === undefined) {
				throw new Error("Session or MPD server not initialized");
			}

			await connectAndBrowse(session, mpdServer);
			await session.restart();
			await opensIntoHome(session);
		});
	});
