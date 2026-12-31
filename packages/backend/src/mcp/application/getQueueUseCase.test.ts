import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import { getQueueUseCase } from "./getQueueUseCase.js";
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

describe("getQueueUseCase", () => {
	it("returns total queue length and songs truncated to limit", async () => {
		const songs = [
			create(SongSchema, { path: "1.flac" }),
			create(SongSchema, { path: "2.flac" }),
			create(SongSchema, { path: "3.flac" }),
		];
		const mpdClient = makeMpdClient((req) => {
			expect(req.command?.case).toBe("playlistinfo");
			return makeMpdResponse({
				command: { case: "playlistinfo", value: { songs } },
			});
		});

		const result = await getQueueUseCase({
			limit: 2,
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result.total).toBe(3);
		expect(result.songs).toEqual(songs.slice(0, 2));
	});

	it("returns zero total and empty songs when queue is empty", async () => {
		const mpdClient = makeMpdClient(() =>
			makeMpdResponse({
				command: { case: "playlistinfo", value: { songs: [] } },
			}),
		);

		const result = await getQueueUseCase({
			limit: 10,
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({ total: 0, songs: [] });
	});

	it("throws UnexpectedMpdResponseError on mismatched response", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getQueueUseCase({
				limit: 10,
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is set", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getQueueUseCase({
				limit: 10,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
