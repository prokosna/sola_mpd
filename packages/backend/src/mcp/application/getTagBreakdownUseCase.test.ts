import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getTagBreakdownUseCase } from "./getTagBreakdownUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("getTagBreakdownUseCase", () => {
	it("refreshes the index and delegates tag and optional limit to index.breakdown", async () => {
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
			rows: [{ value: "ECM", song_count: 8, duration_seconds: 1800 }],
			distinct_values_seen: 1,
		};
		const index = makeLibraryIndex({
			breakdown: vi.fn(() => expected),
		});
		const registry = makeLibraryIndexRegistry(index);

		const withLimit = await getTagBreakdownUseCase({
			tag: "label",
			limit: 10,
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry: registry,
		});
		const withoutLimit = await getTagBreakdownUseCase({
			tag: "genre",
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry: registry,
		});

		expect(withLimit).toEqual(expected);
		expect(withoutLimit).toEqual(expected);
		expect(index.breakdown).toHaveBeenNthCalledWith(1, "label", 10);
		expect(index.breakdown).toHaveBeenNthCalledWith(2, "genre", undefined);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getTagBreakdownUseCase({
				tag: "genre",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
