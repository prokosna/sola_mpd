import { test } from "@playwright/test";
import { bootsToLanding } from "../scenarios/boot.js";
import { filtersAndRestoresSelection } from "../scenarios/browserFilter.js";
import { resizesColumnWithoutScrolling } from "../scenarios/columnResize.js";
import { showsCoverArtOfPlayingSong } from "../scenarios/coverArt.js";
import {
	reflectsDatabaseUpdates,
	reflectsDatabaseUpdatesOnLibraryPages,
} from "../scenarios/databaseUpdates.js";
import { findsAndQueuesSongsNeedingEscaping } from "../scenarios/escaping.js";
import {
	excludesSongsAndClearsFromPill,
	includesSongsAndShowsCountOverlay,
} from "../scenarios/globalFilter.js";
import { connectAndBrowse, opensIntoHome } from "../scenarios/mpdProfile.js";
import { createsAndDeletesPlaylist } from "../scenarios/playlist.js";
import { queuesAndPlaysSong } from "../scenarios/playQueue.js";
import { managesAndQueuesRadioStation } from "../scenarios/radioStations.js";
import { facetsPanelsAndKeepsSongOrder } from "../scenarios/recentlyAdded.js";
import { searchesAndSavesQuery } from "../scenarios/search.js";
import {
	persistsSharedCoverArtSetting,
	showsAboutVersion,
	switchesAndDeletesMpdProfile,
} from "../scenarios/settings.js";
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

		for (const [title, run] of [
			[
				"adds a song to the play queue and plays and pauses it",
				queuesAndPlaysSong,
			],
			[
				"resizes a column by dragging without scrolling the table",
				resizesColumnWithoutScrolling,
			],
			[
				"shows the playing song's cover art and a placeholder without one",
				showsCoverArtOfPlayingSong,
			],
			[
				"filters in Browser and restores the selection from the URL",
				filtersAndRestoresSelection,
			],
			[
				"excludes songs from the global filter and clears the pill",
				excludesSongsAndClearsFromPill,
			],
			[
				"filters songs with the global include input and shows the count overlay",
				includesSongsAndShowsCountOverlay,
			],
			[
				"facets Recently Added panels and keeps its fixed song order",
				facetsPanelsAndKeepsSongOrder,
			],
			[
				"reflects MPD database updates on Recently Added without a reload",
				reflectsDatabaseUpdates,
			],
			[
				"reflects MPD database updates on All Songs, Browser and File Explore without a reload",
				reflectsDatabaseUpdatesOnLibraryPages,
			],
			["searches, saves the query, and deletes it", searchesAndSavesQuery],
			[
				"creates a playlist from a song and deletes it",
				createsAndDeletesPlaylist,
			],
			[
				"adds, renames, queues and deletes a radio station",
				managesAndQueuesRadioStation,
			],
			[
				"finds and queues songs whose tags and file names need escaping",
				findsAndQueuesSongsNeedingEscaping,
			],
			[
				"persists the shared cover art toggle across reload",
				persistsSharedCoverArtSetting,
			],
			[
				"adds, switches, and deletes an MPD profile in Settings",
				switchesAndDeletesMpdProfile,
			],
			["shows the semantic app version on Settings About", showsAboutVersion],
		] as const) {
			test(title, async () => {
				test.skip(
					mpdServer === undefined,
					"mpd binary not installed; skipping real MPD E2E test",
				);
				if (session === undefined || mpdServer === undefined) {
					throw new Error("Session or MPD server not initialized");
				}
				await run(session, mpdServer);
			});
		}
	});
