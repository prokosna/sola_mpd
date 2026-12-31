import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import { setVolumeUseCase } from "./setVolumeUseCase.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("setVolumeUseCase", () => {
	it("sends a setvol command for the resolved profile", async () => {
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
			expect(req.command).toMatchObject({
				case: "setvol",
				value: { vol: 65 },
			});
			return makeMpdResponse({});
		});

		await setVolumeUseCase({
			volume: 65,
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(mpdClient.execute).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile exists", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			setVolumeUseCase({
				volume: 50,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
