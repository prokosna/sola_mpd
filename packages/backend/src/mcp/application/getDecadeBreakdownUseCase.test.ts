import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getDecadeBreakdownUseCase } from "./getDecadeBreakdownUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("getDecadeBreakdownUseCase", () => {
	it("refreshes the index and returns index.decadeBreakdown()", async () => {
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
			rows: [{ decade: "1990s", song_count: 20, duration_seconds: 5000 }],
			distinct_values_seen: 1,
		};
		const index = makeLibraryIndex({
			decadeBreakdown: vi.fn(() => expected),
		});

		const result = await getDecadeBreakdownUseCase({
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry: makeLibraryIndexRegistry(index),
		});

		expect(result).toEqual(expected);
		expect(index.refreshIfNeeded).toHaveBeenCalledOnce();
		expect(index.decadeBreakdown).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getDecadeBreakdownUseCase({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
