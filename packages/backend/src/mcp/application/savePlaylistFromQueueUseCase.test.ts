import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import { savePlaylistFromQueueUseCase } from "./savePlaylistFromQueueUseCase.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("savePlaylistFromQueueUseCase", () => {
	it("saves the queue under the given playlist name", async () => {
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
				case: "save",
				value: { name: "Roadtrip" },
			});
			return makeMpdResponse({});
		});

		await savePlaylistFromQueueUseCase({
			name: "Roadtrip",
			mpdClient,
			mpdProfileStateRepository: repo,
		});

		expect(mpdClient.execute).toHaveBeenCalledOnce();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			savePlaylistFromQueueUseCase({
				name: "Roadtrip",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
