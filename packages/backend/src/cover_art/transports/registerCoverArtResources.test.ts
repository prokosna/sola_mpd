import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { ConfigRepositories } from "../../configs/repositories/ConfigRepository.js";
import type { ResourceHandler } from "../../lib/resources/ResourceServer.js";
import type { CoverArtDependencies } from "../application/findCoverArt.js";
import type { SongCoverArtSource } from "../services/SongCoverArtSource.js";
import { registerCoverArtResources } from "./registerCoverArtResources.js";

const data = new Uint8Array([1]);

const passThrough = {
	getOrLoad: async <V>(_key: string, load: () => Promise<{ value: V }>) =>
		(await load()).value,
};

function setup(
	find: SongCoverArtSource["find"],
	web: Partial<CoverArtDependencies> = {},
	webSourcesEnabled = false,
) {
	const handlers = new Map<string, ResourceHandler>();
	registerCoverArtResources(
		{
			handle: (name, handler) => {
				handlers.set(name, handler);
			},
		},
		{
			configRepositories: {
				mpdProfileState: {
					get: () =>
						create(MpdProfileStateSchema, {
							profiles: [{ name: "default" }],
						}),
				},
			} as unknown as ConfigRepositories,
			songCoverArtSource: { find },
			songCoverArtCache: passThrough,
			albumCoverCache: passThrough,
			releaseGroupIdsCache: passThrough,
			mpdClient: { readSongTags: async () => undefined },
			albumCoverSource: { findFrontCover: async () => undefined },
			releaseGroupCatalog: { findReleaseGroupIds: async () => [] },
			...web,
			workspaceSettingsRepository: {
				get: () =>
					create(WorkspaceSettingsSchema, {
						coverArt: { webSourcesEnabled },
					}),
			},
		},
	);
	return async (query: string) => {
		const handler = handlers.get("cover-art");
		if (handler === undefined) {
			throw new Error("Not registered");
		}
		return handler({ params: new URLSearchParams(query) });
	};
}

const QUERY = "profile=default&path=a%2Fb%20%26.flac&v=1&policy=w0";

describe("registerCoverArtResources", () => {
	it("serves the cover as immutable", async () => {
		const find = vi.fn(async () => ({ data, mimeType: "image/png" }));

		await expect(setup(find)(QUERY)).resolves.toEqual({
			status: 200,
			body: data,
			contentType: "image/png",
			cacheControl: "private, max-age=31536000, immutable",
		});
		expect(find).toHaveBeenCalledWith(
			expect.objectContaining({ path: "a/b &.flac" }),
		);
	});

	it("lets a web cover be cached for a day", async () => {
		const request = setup(
			async () => undefined,
			{
				mpdClient: {
					readSongTags: async () => ({
						MUSICBRAINZ_ALBUMID: ["0000000a-1111-2222-3333-444444444444"],
					}),
				},
				albumCoverSource: {
					findFrontCover: async () => ({ data, mimeType: "image/png" }),
				},
			},
			true,
		);

		await expect(
			request("profile=default&path=a&v=1&policy=w1"),
		).resolves.toMatchObject({
			status: 200,
			cacheControl: "private, max-age=86400",
		});
	});

	it.each([
		["another policy", "&policy=w1"],
		["no policy", ""],
	])("does not let %s be cached", async (_label, policy) => {
		const query = `profile=default&path=a&v=1${policy}`;
		const found = setup(async () => ({ data, mimeType: "image/png" }));
		await expect(found(query)).resolves.toMatchObject({
			status: 200,
			cacheControl: "no-store",
		});

		const missing = setup(async () => undefined);
		await expect(missing(query)).resolves.toEqual({
			status: 204,
			cacheControl: "no-store",
		});
	});

	it.each([
		"path=a&v=1",
		"profile=default&v=1",
		"profile=default&path=a",
		"profile=default&path=&v=1",
	])("answers 400 for %s", async (query) => {
		const request = setup(vi.fn(async () => undefined));

		await expect(request(query)).resolves.toEqual({
			status: 400,
			cacheControl: "no-store",
		});
	});

	it.each([
		[204, "there is no cover", QUERY, "private, max-age=3600"],
		[404, "the profile is unknown", "profile=other&path=a&v=1", "no-store"],
	])("answers %i when %s", async (status, _label, query, cacheControl) => {
		const request = setup(vi.fn(async () => undefined));

		await expect(request(query)).resolves.toEqual({
			status,
			cacheControl,
		});
	});

	it("answers an uncacheable 500 when the lookup fails", async () => {
		vi.spyOn(console, "warn").mockImplementation(() => {});
		vi.spyOn(console, "error").mockImplementation(() => {});
		const request = setup(async () => {
			throw new Error("boom");
		});

		await expect(request(QUERY)).resolves.toEqual({
			status: 500,
			cacheControl: "no-store",
		});
	});
});
