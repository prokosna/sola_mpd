import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
import { describe, expect, it, vi } from "vitest";
import { UnexpectedMpdResponseError } from "./executeMpdCommand.js";
import { listPlaylistsUseCase } from "./listPlaylistsUseCase.js";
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

describe("listPlaylistsUseCase", () => {
	it("returns playlists from the listplaylists command", async () => {
		const playlists = [
			create(PlaylistSchema, { name: "Favorites" }),
			create(PlaylistSchema, { name: "Ambient" }),
		];
		const mpdClient = makeMpdClient((req) => {
			expect(req.command?.case).toBe("listplaylists");
			return makeMpdResponse({
				command: { case: "listplaylists", value: { playlists } },
			});
		});

		const result = await listPlaylistsUseCase({
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual(playlists);
	});

	it("returns an empty array when MPD has no playlists", async () => {
		const mpdClient = makeMpdClient(() =>
			makeMpdResponse({
				command: { case: "listplaylists", value: { playlists: [] } },
			}),
		);

		const result = await listPlaylistsUseCase({
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual([]);
	});

	it("throws UnexpectedMpdResponseError when response case is not listplaylists", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			listPlaylistsUseCase({
				mpdClient,
				mpdProfileStateRepository: repoWithDefaultProfile(),
			}),
		).rejects.toThrow(UnexpectedMpdResponseError);
	});

	it("throws NoCurrentMpdProfileError when no default profile is set", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			listPlaylistsUseCase({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
