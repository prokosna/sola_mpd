import { create } from "@bufbuild/protobuf";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	Song_MetadataTag,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	SearchFilterRequiredError,
	searchLibraryUseCase,
} from "./searchLibraryUseCase.js";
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

describe("searchLibraryUseCase", () => {
	it("builds search conditions, sort, and window and returns matching songs", async () => {
		const songs = [create(SongSchema, { path: "jazz/track.flac" })];
		let captured: MpdRequest | undefined;
		const mpdClient = makeMpdClient((req) => {
			captured = req;
			return makeMpdResponse({
				command: { case: "search", value: { songs } },
			});
		});

		const result = await searchLibraryUseCase({
			filter: { artist: "Bill Evans" },
			limit: 20,
			offset: 10,
			sort: "date",
			sortDescending: true,
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual(songs);
		expect(captured?.command?.case).toBe("search");
		if (captured?.command?.case === "search") {
			expect(captured.command.value.conditions).toHaveLength(1);
			expect(captured.command.value.sort).toMatchObject({
				tag: Song_MetadataTag.DATE,
				descending: true,
			});
			expect(captured.command.value.window).toMatchObject({
				start: 10,
				end: 30,
			});
		}
	});

	it("throws SearchFilterRequiredError when filter produces no conditions", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			searchLibraryUseCase({
				filter: {},
				limit: 10,
				offset: 0,
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(SearchFilterRequiredError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("propagates invalid added_since date error before calling MPD", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			searchLibraryUseCase({
				filter: { added_since: "not-a-date" },
				limit: 10,
				offset: 0,
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow("added_since is not a valid date");
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("throws UnexpectedMpdResponseError when response case mismatches", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			searchLibraryUseCase({
				filter: { genre: "Jazz" },
				limit: 10,
				offset: 0,
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			searchLibraryUseCase({
				filter: { genre: "Jazz" },
				limit: 10,
				offset: 0,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
