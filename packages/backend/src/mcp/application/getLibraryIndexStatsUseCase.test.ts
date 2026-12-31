import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getLibraryIndexStatsUseCase } from "./getLibraryIndexStatsUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("getLibraryIndexStatsUseCase", () => {
	it("refreshes the index and returns its stats", async () => {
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
		const stats = {
			song_count: 42,
			last_built_at: "2026-01-01T00:00:00.000Z",
			last_source_signature: "sig-1",
		};
		const index = makeLibraryIndex({ stats: vi.fn(() => stats) });

		const result = await getLibraryIndexStatsUseCase({
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry: makeLibraryIndexRegistry(index),
		});

		expect(result).toEqual(stats);
		expect(index.refreshIfNeeded).toHaveBeenCalledOnce();
		expect(index.stats).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getLibraryIndexStatsUseCase({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
