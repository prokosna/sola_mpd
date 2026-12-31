import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { clearQueueUseCase } from "./clearQueueUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("clearQueueUseCase", () => {
	it("sends a clear command for the resolved profile", async () => {
		const profile = makeProfile();
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [profile],
				currentProfile: profile,
			}),
		);
		const mpdClient = makeMpdClient((req) => {
			expect(req.profile).toEqual(profile);
			expect(req.command?.case).toBe("clear");
			return makeMpdResponse({});
		});

		await clearQueueUseCase({
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(mpdClient.execute).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			clearQueueUseCase({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
