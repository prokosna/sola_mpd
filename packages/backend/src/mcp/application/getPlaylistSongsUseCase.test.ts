import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import { getPlaylistSongsUseCase } from "./getPlaylistSongsUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

function repoWithDefaultProfile() {
	const profile = makeProfile();
	const repo = makeMpdProfileStateRepository();
	vi.mocked(repo.get).mockReturnValue(
		create(MpdProfileStateSchema, {
			profiles: [profile],
			currentProfile: profile,
		}),
	);
	return repo;
}

describe("getPlaylistSongsUseCase", () => {
	it("fetches songs for the named playlist via listplaylistinfo", async () => {
		const songs = [create(SongSchema, { path: "a.flac" })];
		const mpdClient = makeMpdClient((req) => {
			expect(req.command).toMatchObject({
				case: "listplaylistinfo",
				value: { name: "Focus" },
			});
			return makeMpdResponse({
				command: { case: "listplaylistinfo", value: { songs } },
			});
		});

		const result = await getPlaylistSongsUseCase({
			name: "Focus",
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual(songs);
	});

	it("throws UnexpectedMpdResponseError when response case mismatches", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getPlaylistSongsUseCase({
				name: "Focus",
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getPlaylistSongsUseCase({
				name: "Focus",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
