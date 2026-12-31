import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { addUriToQueueUseCase } from "./addUriToQueueUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("addUriToQueueUseCase", () => {
	it("executes an add command for the URI on the resolved profile", async () => {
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
				case: "add",
				value: { uri: "music/album/track.flac" },
			});
			return makeMpdResponse({});
		});

		await addUriToQueueUseCase({
			uri: "music/album/track.flac",
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(mpdClient.execute).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			addUriToQueueUseCase({
				uri: "music/a.flac",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
