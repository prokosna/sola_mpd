import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoadingCacheMemory } from "../../lib/cache/LoadingCacheMemory.js";
import { createFakeClock } from "../../lib/clock/fakeClock.js";
import type { AlbumName, AlbumRef, CoverArt } from "../types/coverArt.js";
import { findWebCoverArt } from "./findWebCoverArt.js";

const RELEASE = "0000000a-1111-2222-3333-444444444444";
const GROUP = "0000000b-1111-2222-3333-444444444444";
const FOUND = "0000000c-1111-2222-3333-444444444444";
const CONTACT = "me@example.org";
const DAY_MS = 86_400_000;

const web: CoverArt = { data: new Uint8Array([2]), mimeType: "image/jpeg" };
const profile = create(MpdProfileSchema, { name: "default" });

const tags = {
	MUSICBRAINZ_ALBUMID: [RELEASE],
	MUSICBRAINZ_RELEASEGROUPID: [GROUP],
	Album: ["Blue"],
	Artist: ["A"],
};

function setup() {
	const { clock, advance } = createFakeClock();
	const settings = { webSourcesEnabled: true, musicbrainzContact: "" };
	const createCache = <V>() =>
		new LoadingCacheMemory<V>({ maxBytes: 100_000, sizeOf: () => 1, clock });
	const mpdClient = {
		readSongTags: vi.fn(
			async (): Promise<Record<string, string[]> | undefined> => tags,
		),
	};
	const albumCoverSource = {
		findFrontCover: vi.fn(
			async (_album: AlbumRef): Promise<CoverArt | undefined> => undefined,
		),
	};
	const releaseGroupCatalog = {
		findReleaseGroupIds: vi.fn(
			async (
				_album: AlbumName,
				_contact: string,
				_options?: { isStillWanted?: () => boolean },
			): Promise<string[]> => [FOUND],
		),
	};
	const deps = {
		mpdClient,
		albumCoverSource,
		albumCoverCache: createCache<CoverArt | undefined>(),
		releaseGroupCatalog,
		releaseGroupIdsCache: createCache<string[]>(),
		workspaceSettings: {
			get: () => create(WorkspaceSettingsSchema, { coverArt: settings }),
		},
	};
	const lookUp = () => findWebCoverArt({ ...deps, profile, path: "a/b.flac" });
	const requested = () =>
		albumCoverSource.findFrontCover.mock.calls.map(([album]) => album.id);
	return { ...deps, settings, advance, lookUp, requested };
}

describe("findWebCoverArt", () => {
	beforeEach(() => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	it("reads and sends nothing while web sources are off", async () => {
		const test = setup();
		test.settings.webSourcesEnabled = false;
		test.settings.musicbrainzContact = CONTACT;

		await expect(test.lookUp()).resolves.toBeUndefined();
		expect(test.mpdClient.readSongTags).not.toHaveBeenCalled();
		expect(test.requested()).toEqual([]);
		expect(test.releaseGroupCatalog.findReleaseGroupIds).not.toHaveBeenCalled();
	});

	it("asks nothing about a song MPD does not know", async () => {
		const test = setup();
		test.mpdClient.readSongTags.mockResolvedValue(undefined);

		await expect(test.lookUp()).resolves.toBeUndefined();
		expect(test.requested()).toEqual([]);
	});

	it("unwants a waiting search once the contact changes", async () => {
		const test = setup();
		test.settings.musicbrainzContact = CONTACT;
		const wanted: (boolean | undefined)[] = [];
		test.releaseGroupCatalog.findReleaseGroupIds.mockImplementation(
			async (_album, _contact, options) => {
				wanted.push(options?.isStillWanted?.());
				test.settings.musicbrainzContact = "";
				wanted.push(options?.isStillWanted?.());
				return [];
			},
		);

		await test.lookUp();

		expect(wanted).toEqual([true, false]);
	});

	it("asks by release ID, then by release group ID, and stops at a hit", async () => {
		const test = setup();
		test.albumCoverSource.findFrontCover.mockImplementation(async (album) =>
			album.kind === "release-group" ? web : undefined,
		);

		await expect(test.lookUp()).resolves.toBe(web);
		expect(test.requested()).toEqual([RELEASE, GROUP]);
	});

	it("never searches by name without a contact", async () => {
		const test = setup();

		await expect(test.lookUp()).resolves.toBeUndefined();
		expect(test.releaseGroupCatalog.findReleaseGroupIds).not.toHaveBeenCalled();
	});

	it("searches by name after the IDs, with a contact", async () => {
		const test = setup();
		test.settings.musicbrainzContact = CONTACT;
		test.albumCoverSource.findFrontCover.mockImplementation(async (album) =>
			album.id === FOUND ? web : undefined,
		);

		await expect(test.lookUp()).resolves.toBe(web);
		expect(
			test.releaseGroupCatalog.findReleaseGroupIds,
		).toHaveBeenCalledExactlyOnceWith(
			{ album: "Blue", artists: ["A"] },
			CONTACT,
			expect.anything(),
		);
		expect(test.requested()).toEqual([RELEASE, GROUP, FOUND]);
	});

	it("keeps misses for a day and hits for a week", async () => {
		const test = setup();
		test.settings.musicbrainzContact = CONTACT;
		test.releaseGroupCatalog.findReleaseGroupIds.mockResolvedValue([]);

		await test.lookUp();
		await test.advance(DAY_MS - 1);
		await test.lookUp();
		expect(test.requested()).toHaveLength(2);

		test.albumCoverSource.findFrontCover.mockResolvedValue(web);
		await test.advance(1);
		await test.lookUp();
		await test.advance(7 * DAY_MS - 1);
		await test.lookUp();
		expect(test.requested()).toHaveLength(3);
		expect(test.releaseGroupCatalog.findReleaseGroupIds).toHaveBeenCalledTimes(
			1,
		);
	});

	it("returns a hit although an earlier lookup failed", async () => {
		const test = setup();
		test.albumCoverSource.findFrontCover.mockImplementation(async (album) => {
			if (album.kind === "release") {
				throw new Error("boom");
			}
			return web;
		});

		await expect(test.lookUp()).resolves.toBe(web);
	});

	it.each(["findFrontCover", "findReleaseGroupIds"] as const)(
		"rejects and asks again later when %s fails and nothing is found",
		async (failing) => {
			const test = setup();
			test.settings.musicbrainzContact = CONTACT;
			const fail = async () => {
				throw new Error("boom");
			};
			const mock =
				failing === "findFrontCover"
					? test.albumCoverSource.findFrontCover
					: test.releaseGroupCatalog.findReleaseGroupIds;
			mock.mockImplementation(fail);

			await expect(test.lookUp()).rejects.toThrow("Web cover art lookup");
			const calls = mock.mock.calls.length;
			await expect(test.lookUp()).rejects.toThrow("Web cover art lookup");
			expect(mock.mock.calls.length).toBeGreaterThan(calls);
		},
	);

	it("stops asking once web sources are switched off", async () => {
		const test = setup();
		test.settings.musicbrainzContact = CONTACT;
		test.albumCoverSource.findFrontCover.mockImplementationOnce(async () => {
			test.settings.webSourcesEnabled = false;
			return web;
		});

		await expect(test.lookUp()).resolves.toBeUndefined();
		expect(test.requested()).toEqual([RELEASE]);
		expect(test.releaseGroupCatalog.findReleaseGroupIds).not.toHaveBeenCalled();
	});

	it("does not fail a lookup that was switched off mid-way", async () => {
		const test = setup();
		test.albumCoverSource.findFrontCover.mockImplementationOnce(async () => {
			test.settings.webSourcesEnabled = false;
			throw new Error("boom");
		});

		await expect(test.lookUp()).resolves.toBeUndefined();
	});
});
