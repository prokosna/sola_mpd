import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getRecentlyAddedByArtistUseCase } from "./getRecentlyAddedByArtistUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

function setup() {
	const profile = makeProfile();
	const repo = makeMpdProfileStateRepository();
	vi.mocked(repo.get).mockReturnValue(
		create(MpdProfileStateSchema, {
			profiles: [profile],
			currentProfile: profile,
		}),
	);
	const mpdClient = makeMpdClient(() =>
		makeMpdResponse({
			command: { case: "listAllSongs", value: { songs: [] } },
		}),
	);
	const expected = {
		rows: [
			{
				artist: "Pat Metheny",
				last_added: "2026-01-10T00:00:00.000Z",
				first_added: "2026-01-01T00:00:00.000Z",
				song_count: 12,
			},
		],
		distinct_values_seen: 1,
	};
	const index = makeLibraryIndex({
		recentlyAddedByArtist: vi.fn(() => expected),
	});
	return {
		repo,
		mpdClient,
		index,
		libraryIndexRegistry: makeLibraryIndexRegistry(index),
		expected,
	};
}

describe("getRecentlyAddedByArtistUseCase", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("computes the since cutoff when sinceDays is provided", async () => {
		vi.useFakeTimers();
		vi.setSystemTime(new Date("2026-03-15T12:00:00.000Z"));
		const { repo, mpdClient, index, libraryIndexRegistry, expected } = setup();

		const result = await getRecentlyAddedByArtistUseCase({
			limit: 10,
			sinceDays: 7,
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry,
		});

		expect(result).toEqual(expected);
		expect(index.recentlyAddedByArtist).toHaveBeenCalledWith({
			limit: 10,
			since: new Date("2026-03-08T12:00:00.000Z"),
		});
	});

	it("passes since=undefined when sinceDays is omitted", async () => {
		const { repo, mpdClient, index, libraryIndexRegistry, expected } = setup();

		const result = await getRecentlyAddedByArtistUseCase({
			limit: 5,
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry,
		});

		expect(result).toEqual(expected);
		expect(index.recentlyAddedByArtist).toHaveBeenCalledWith({
			limit: 5,
			since: undefined,
		});
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const { mpdClient, libraryIndexRegistry } = setup();

		await expect(
			getRecentlyAddedByArtistUseCase({
				limit: 5,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry,
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
