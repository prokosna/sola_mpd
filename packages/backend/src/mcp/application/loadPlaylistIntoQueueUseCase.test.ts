import { create } from "@bufbuild/protobuf";
import { MpdPlayerStatusSchema } from "@sola_mpd/shared/src/models/mpd/mpd_player_pb.js";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import {
	loadPlaylistIntoQueueUseCase,
	PlaylistQueueReadbackError,
} from "./loadPlaylistIntoQueueUseCase.js";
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

function songs(paths: string[]) {
	return paths.map((p) => create(SongSchema, { path: p }));
}

describe("loadPlaylistIntoQueueUseCase", () => {
	it("loads playlist and identifies skipped URIs from appended queue items", async () => {
		const mpdClient = makeMpdClient((req) => {
			switch (req.command?.case) {
				case "listplaylistinfo":
					expect(req.command.value.name).toBe("Mix");
					return makeMpdResponse({
						command: {
							case: "listplaylistinfo",
							value: { songs: songs(["a.flac", "missing.flac", "b.flac"]) },
						},
					});
				case "status":
					return makeMpdResponse({
						command: {
							case: "status",
							value: {
								status: create(MpdPlayerStatusSchema, { playQueueLength: 1 }),
							},
						},
					});
				case "load":
					expect(req.command.value.name).toBe("Mix");
					return makeMpdResponse({});
				case "playlistinfo":
					return makeMpdResponse({
						command: {
							case: "playlistinfo",
							value: {
								songs: songs(["existing.flac", "a.flac", "b.flac"]),
							},
						},
					});
				default:
					return makeMpdResponse({});
			}
		});

		const result = await loadPlaylistIntoQueueUseCase({
			name: "Mix",
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({
			requested: 3,
			skippedUris: ["missing.flac"],
		});
	});

	it("returns zero requested and no skippedUris for an empty playlist", async () => {
		const mpdClient = makeMpdClient((req) => {
			switch (req.command?.case) {
				case "listplaylistinfo":
					return makeMpdResponse({
						command: { case: "listplaylistinfo", value: { songs: [] } },
					});
				case "status":
					return makeMpdResponse({
						command: {
							case: "status",
							value: {
								status: create(MpdPlayerStatusSchema, { playQueueLength: 0 }),
							},
						},
					});
				case "playlistinfo":
					return makeMpdResponse({
						command: { case: "playlistinfo", value: { songs: [] } },
					});
				default:
					return makeMpdResponse({});
			}
		});

		const result = await loadPlaylistIntoQueueUseCase({
			name: "Empty",
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({ requested: 0, skippedUris: [] });
	});

	it("throws UnexpectedMpdResponseError when listplaylistinfo or status is invalid", async () => {
		const badPlaylistClient = makeMpdClient(() => makeMpdResponse({}));
		await expect(
			loadPlaylistIntoQueueUseCase({
				name: "Mix",
				mpdClient: badPlaylistClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);

		const badStatusClient = makeMpdClient((req) => {
			if (req.command?.case === "listplaylistinfo") {
				return makeMpdResponse({
					command: { case: "listplaylistinfo", value: { songs: [] } },
				});
			}
			return makeMpdResponse({ command: { case: "status", value: {} } });
		});
		await expect(
			loadPlaylistIntoQueueUseCase({
				name: "Mix",
				mpdClient: badStatusClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("wraps queue readback failures in PlaylistQueueReadbackError", async () => {
		const mpdClient = makeMpdClient((req) => {
			switch (req.command?.case) {
				case "listplaylistinfo":
					return makeMpdResponse({
						command: {
							case: "listplaylistinfo",
							value: { songs: songs(["a.flac"]) },
						},
					});
				case "status":
					return makeMpdResponse({
						command: {
							case: "status",
							value: {
								status: create(MpdPlayerStatusSchema, { playQueueLength: 0 }),
							},
						},
					});
				case "load":
					return makeMpdResponse({});
				case "playlistinfo":
					throw new Error("connection lost");
				default:
					return makeMpdResponse({});
			}
		});

		await expect(
			loadPlaylistIntoQueueUseCase({
				name: "Mix",
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(PlaylistQueueReadbackError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			loadPlaylistIntoQueueUseCase({
				name: "Mix",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
