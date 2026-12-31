import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getFormatDistributionUseCase } from "./getFormatDistributionUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("getFormatDistributionUseCase", () => {
	it("refreshes the index and returns index.formatDistribution()", async () => {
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
				{ format: "44100:16:2", song_count: 100, duration_seconds: 24000 },
			],
			distinct_values_seen: 1,
		};
		const index = makeLibraryIndex({
			formatDistribution: vi.fn(() => expected),
		});

		const result = await getFormatDistributionUseCase({
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry: makeLibraryIndexRegistry(index),
		});

		expect(result).toEqual(expected);
		expect(index.refreshIfNeeded).toHaveBeenCalledOnce();
		expect(index.formatDistribution).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getFormatDistributionUseCase({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
