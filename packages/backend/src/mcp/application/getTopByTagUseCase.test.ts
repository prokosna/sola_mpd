import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getTopByTagUseCase } from "./getTopByTagUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("getTopByTagUseCase", () => {
	it("refreshes the index and delegates to index.topByTag", async () => {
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
			rows: [{ value: "Jazz", song_count: 15, duration_seconds: 3600 }],
			distinct_values_seen: 4,
		};
		const index = makeLibraryIndex({
			topByTag: vi.fn(() => expected),
		});

		const result = await getTopByTagUseCase({
			tag: "genre",
			by: "duration",
			limit: 5,
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry: makeLibraryIndexRegistry(index),
		});

		expect(result).toEqual(expected);
		expect(index.refreshIfNeeded).toHaveBeenCalledOnce();
		expect(index.topByTag).toHaveBeenCalledWith("genre", "duration", 5);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getTopByTagUseCase({
				tag: "artist",
				by: "count",
				limit: 10,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
