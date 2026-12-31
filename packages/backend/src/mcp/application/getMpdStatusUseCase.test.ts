import { create } from "@bufbuild/protobuf";
import {
	MpdPlayerStatus_PlaybackState,
	MpdPlayerStatusSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_player_pb.js";
import {
	type MpdProfile,
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getMpdStatusUseCase } from "./getMpdStatusUseCase.js";
import {
	MpdProfileNotFoundError,
	NoCurrentMpdProfileError,
} from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

function makeRepoWithProfile(
	profile: MpdProfile,
	extraProfiles: MpdProfile[] = [],
) {
	const repo = makeMpdProfileStateRepository();
	vi.mocked(repo.get).mockReturnValue(
		create(MpdProfileStateSchema, {
			profiles: [profile, ...extraProfiles],
			currentProfile: profile,
		}),
	);
	return repo;
}

describe("getMpdStatusUseCase", () => {
	it("fetches status and currentsong for the current profile", async () => {
		const profile = makeProfile();
		const status = create(MpdPlayerStatusSchema, {
			playbackState: MpdPlayerStatus_PlaybackState.PLAY,
			song: 2,
		});
		const currentSong = create(SongSchema, { path: "artist/track.flac" });
		const commands: string[] = [];
		const mpdClient = makeMpdClient((req) => {
			commands.push(req.command?.case ?? "");
			expect(req.profile).toEqual(profile);
			if (req.command?.case === "status") {
				return makeMpdResponse({
					command: { case: "status", value: { status } },
				});
			}
			return makeMpdResponse({
				command: { case: "currentsong", value: { song: currentSong } },
			});
		});

		const result = await getMpdStatusUseCase({
			mpdClient,
			mpdProfileStateRepository: makeRepoWithProfile(profile),
		});

		expect(commands.sort()).toEqual(["currentsong", "status"]);
		expect(result.status).toEqual(status);
		expect(result.currentSong).toEqual(currentSong);
	});

	it("returns undefined fields when MPD responses have no status or currentsong", async () => {
		const profile = makeProfile();
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		const result = await getMpdStatusUseCase({
			mpdClient,
			mpdProfileStateRepository: makeRepoWithProfile(profile),
		});

		expect(result).toEqual({ status: undefined, currentSong: undefined });
	});

	it("targets the named profile when profileName is provided", async () => {
		const defaultProfile = makeProfile();
		const studioProfile = create(MpdProfileSchema, {
			name: "studio",
			host: "studio.local",
			port: 6601,
		});
		const mpdClient = makeMpdClient((req) => {
			expect(req.profile).toEqual(studioProfile);
			return makeMpdResponse({});
		});

		await getMpdStatusUseCase({
			profileName: "studio",
			mpdClient,
			mpdProfileStateRepository: makeRepoWithProfile(defaultProfile, [
				studioProfile,
			]),
		});

		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
	});

	it("throws when profile resolution fails", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));
		const emptyRepo = makeMpdProfileStateRepository();

		await expect(
			getMpdStatusUseCase({
				mpdClient,
				mpdProfileStateRepository: emptyRepo,
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);

		await expect(
			getMpdStatusUseCase({
				profileName: "missing",
				mpdClient,
				mpdProfileStateRepository: makeRepoWithProfile(makeProfile()),
			}),
		).rejects.toThrow(MpdProfileNotFoundError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
