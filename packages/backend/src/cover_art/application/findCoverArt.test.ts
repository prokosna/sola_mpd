import { create } from "@bufbuild/protobuf";
import {
	type MpdProfileState,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import { LoadingCacheMemory } from "../../lib/cache/LoadingCacheMemory.js";
import { createFakeClock } from "../../lib/clock/fakeClock.js";
import type { AlbumRef, CoverArt } from "../types/coverArt.js";
import { findCoverArt, UnknownCoverArtProfileError } from "./findCoverArt.js";

const RELEASE = "0000000a-1111-2222-3333-444444444444";
const CONTACT = "me@example.org";

const local: CoverArt = { data: new Uint8Array([1]), mimeType: "image/png" };
const web: CoverArt = { data: new Uint8Array([2]), mimeType: "image/jpeg" };

const state = create(MpdProfileStateSchema, {
	profiles: [{ name: "default", host: "localhost", port: 6600 }],
});

const tags = { MUSICBRAINZ_ALBUMID: [RELEASE], Album: ["Blue"], Artist: ["A"] };

function setup() {
	const { clock } = createFakeClock();
	const settings = { webSourcesEnabled: true, musicbrainzContact: "" };
	const createCache = <V>() =>
		new LoadingCacheMemory<V>({ maxBytes: 100_000, sizeOf: () => 1, clock });
	const songCoverArtSource = {
		find: vi.fn(async (): Promise<CoverArt | undefined> => undefined),
	};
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
		findReleaseGroupIds: vi.fn(async (): Promise<string[]> => []),
	};
	const deps = {
		songCoverArtSource,
		songCoverArtCache: createCache<CoverArt | undefined>(),
		mpdClient,
		albumCoverSource,
		albumCoverCache: createCache<CoverArt | undefined>(),
		releaseGroupCatalog,
		releaseGroupIdsCache: createCache<string[]>(),
		workspaceSettings: {
			get: () => create(WorkspaceSettingsSchema, { coverArt: settings }),
		},
		mpdProfileStateRepository: {
			get: () => state,
		} as unknown as ConfigRepository<MpdProfileState>,
	};
	const lookUp = (
		input: {
			path?: string;
			profileName?: string;
			expectedPolicyTag?: string;
		} = {},
	) =>
		findCoverArt({
			profileName: "default",
			path: "a/b.flac",
			version: "1",
			...input,
			...deps,
		});
	const expectNoWebRequest = () => {
		expect(albumCoverSource.findFrontCover).not.toHaveBeenCalled();
		expect(releaseGroupCatalog.findReleaseGroupIds).not.toHaveBeenCalled();
	};
	return { ...deps, settings, lookUp, expectNoWebRequest };
}

describe("findCoverArt", () => {
	beforeEach(() => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	it("serves the song's own cover without asking the web", async () => {
		const test = setup();
		test.songCoverArtSource.find.mockResolvedValue(local);

		for (const _ of ["fresh", "cached"]) {
			await expect(test.lookUp()).resolves.toMatchObject({
				coverArt: local,
				origin: "local",
			});
		}
		expect(test.songCoverArtSource.find).toHaveBeenCalledTimes(1);
		test.expectNoWebRequest();
	});

	it("sends nothing to the web while web sources are off", async () => {
		const test = setup();
		test.settings.webSourcesEnabled = false;
		test.settings.musicbrainzContact = CONTACT;

		await expect(test.lookUp({ expectedPolicyTag: "w0" })).resolves.toEqual({
			isPolicyCurrent: true,
		});
		expect(test.mpdClient.readSongTags).not.toHaveBeenCalled();
		test.expectNoWebRequest();
	});

	it("touches nothing for a stream", async () => {
		const test = setup();

		await expect(
			test.lookUp({ path: "http://radio.example/live" }),
		).resolves.toEqual({ isPolicyCurrent: false });
		expect(test.songCoverArtSource.find).not.toHaveBeenCalled();
		expect(test.mpdClient.readSongTags).not.toHaveBeenCalled();
		test.expectNoWebRequest();
	});

	it("does not look up anything for an unknown profile", async () => {
		const test = setup();

		await expect(test.lookUp({ profileName: "elsewhere" })).rejects.toThrow(
			UnknownCoverArtProfileError,
		);
		expect(test.songCoverArtSource.find).not.toHaveBeenCalled();
		test.expectNoWebRequest();
	});

	it.each(["songCoverArtSource", "mpdClient"] as const)(
		"rejects without asking the web when MPD fails in %s",
		async (failing) => {
			const test = setup();
			const fail = async () => {
				throw new Error("MPD is down");
			};
			if (failing === "mpdClient") {
				test.mpdClient.readSongTags.mockImplementation(fail);
			} else {
				test.songCoverArtSource.find.mockImplementation(fail);
			}

			await expect(test.lookUp()).rejects.toThrow("MPD is down");
			test.expectNoWebRequest();
		},
	);

	it("serves a web cover when the song has none", async () => {
		const test = setup();
		test.albumCoverSource.findFrontCover.mockResolvedValue(web);

		await expect(test.lookUp({ expectedPolicyTag: "w1" })).resolves.toEqual({
			coverArt: web,
			origin: "web",
			isPolicyCurrent: true,
		});
	});

	it("reports the policy at the end of a web lookup", async () => {
		const test = setup();
		test.albumCoverSource.findFrontCover.mockImplementationOnce(async () => {
			test.settings.webSourcesEnabled = false;
			return web;
		});

		await expect(test.lookUp({ expectedPolicyTag: "w1" })).resolves.toEqual({
			isPolicyCurrent: false,
		});
	});

	it.each([
		["w1", true],
		["w0", false],
		[undefined, false],
	])(
		"reports whether the expected policy %s is current",
		async (expectedPolicyTag, isPolicyCurrent) => {
			const test = setup();
			test.songCoverArtSource.find.mockResolvedValue(local);

			await expect(test.lookUp({ expectedPolicyTag })).resolves.toMatchObject({
				isPolicyCurrent,
			});
		},
	);
});
