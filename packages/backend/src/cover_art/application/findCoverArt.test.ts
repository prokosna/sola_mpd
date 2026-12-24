import { create } from "@bufbuild/protobuf";
import {
	type MpdProfileState,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import type {
	CoverArtCache,
	CoverArtCacheEntry,
} from "../repositories/CoverArtCache.js";
import type { CoverArtSource } from "../services/CoverArtSource.js";
import type { CoverArt } from "../types/coverArt.js";
import { findCoverArt, UnknownCoverArtProfileError } from "./findCoverArt.js";

const cover: CoverArt = { data: new Uint8Array([1]), mimeType: "image/png" };

const state = create(MpdProfileStateSchema, {
	profiles: [{ name: "default", host: "localhost", port: 6600 }],
});

const hit = (kind: CoverArtSource["kind"] = "local"): CoverArtSource => ({
	kind,
	find: vi.fn(async () => cover),
});
const miss = (): CoverArtSource => ({
	kind: "local",
	find: vi.fn(async () => undefined),
});
const failure = (): CoverArtSource => ({
	kind: "local",
	find: vi.fn(async () => {
		throw new Error("boom");
	}),
});

let stored: Map<string, CoverArtCacheEntry>;
let coverArtCache: CoverArtCache;
let webSourcesEnabled: boolean;

const lookUp = (
	coverArtSources: CoverArtSource[],
	{
		profileName = "default",
		expectedPolicyTag,
	}: { profileName?: string; expectedPolicyTag?: string } = {},
) =>
	findCoverArt({
		expectedPolicyTag,
		profileName,
		path: "a/b.flac",
		version: "1",
		mpdProfileStateRepository: {
			get: () => state,
		} as unknown as ConfigRepository<MpdProfileState>,
		coverArtCache,
		coverArtSources,
		workspaceSettings: {
			get: () =>
				create(WorkspaceSettingsSchema, {
					coverArt: { webSourcesEnabled },
				}),
		},
	});

const find = async (coverArtSources: CoverArtSource[], profileName?: string) =>
	(await lookUp(coverArtSources, { profileName })).coverArt;

describe("findCoverArt", () => {
	beforeEach(() => {
		stored = new Map();
		webSourcesEnabled = false;
		coverArtCache = {
			get: (key) => stored.get(key),
			set: (key, entry) => {
				stored.set(key, entry);
			},
		};
		vi.spyOn(console, "warn").mockImplementation(() => {});
	});

	it("returns the first hit and serves it from the cache afterwards", async () => {
		const first = hit();
		const second = hit();

		await expect(find([first, second])).resolves.toBe(cover);
		await expect(find([first, second])).resolves.toBe(cover);
		expect(first.find).toHaveBeenCalledTimes(1);
		expect(second.find).not.toHaveBeenCalled();
	});

	it("caches a miss", async () => {
		const source = miss();

		await expect(find([source])).resolves.toBeUndefined();
		await expect(find([source])).resolves.toBeUndefined();
		expect(source.find).toHaveBeenCalledTimes(1);
	});

	it("asks web sources only when they are enabled", async () => {
		const web = hit("web");

		await expect(find([web])).resolves.toBeUndefined();
		expect(web.find).not.toHaveBeenCalled();

		webSourcesEnabled = true;
		await expect(find([web])).resolves.toBe(cover);
	});

	it("does not serve a result cached under the other policy", async () => {
		webSourcesEnabled = true;
		await expect(find([hit("web")])).resolves.toBe(cover);

		webSourcesEnabled = false;
		await expect(find([miss()])).resolves.toBeUndefined();
	});

	it.each([
		["w0", true],
		["w1", false],
		[undefined, false],
	])(
		"reports whether the expected policy %s is current, cached or not",
		async (expectedPolicyTag, isPolicyCurrent) => {
			const sources = [hit()];

			for (const _ of ["fresh", "cached"]) {
				await expect(lookUp(sources, { expectedPolicyTag })).resolves.toEqual({
					coverArt: cover,
					isPolicyCurrent,
				});
			}
		},
	);

	it("tries the next source after an error", async () => {
		await expect(find([failure(), hit()])).resolves.toBe(cover);
	});

	it.each([
		["every source throws", [failure(), failure()]],
		["one source throws and the rest miss", [failure(), miss()]],
	])("rejects without caching when %s", async (_label, sources) => {
		await expect(find(sources)).rejects.toThrow("Cover art lookup failed");
		expect(stored.size).toBe(0);
	});

	it("does not ask any source for an unknown profile", async () => {
		const source = hit();

		await expect(find([source], "elsewhere")).rejects.toThrow(
			UnknownCoverArtProfileError,
		);
		expect(source.find).not.toHaveBeenCalled();
		expect(stored.size).toBe(0);
	});
});
