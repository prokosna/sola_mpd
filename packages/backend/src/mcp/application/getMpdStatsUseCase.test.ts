import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { MpdStatsSchema } from "@sola_mpd/shared/src/models/mpd/mpd_stats_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import { getMpdStatsUseCase } from "./getMpdStatsUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("getMpdStatsUseCase", () => {
	it("returns MPD stats from the stats command", async () => {
		const profile = makeProfile();
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [profile],
				currentProfile: profile,
			}),
		);
		const stats = create(MpdStatsSchema, {
			artistsCount: 10,
			albumsCount: 25,
			songsCount: 300,
		});
		const mpdClient = makeMpdClient((req) => {
			expect(req.profile).toEqual(profile);
			expect(req.command?.case).toBe("stats");
			return makeMpdResponse({ command: { case: "stats", value: { stats } } });
		});

		const result = await getMpdStatsUseCase({
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(result).toEqual(stats);
	});

	it("throws UnexpectedMpdResponseError when response is not a stats payload", async () => {
		const profile = makeProfile();
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [profile],
				currentProfile: profile,
			}),
		);
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getMpdStatsUseCase({
				mpdClient,
				mpdProfileStateRepository: repo,
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getMpdStatsUseCase({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
