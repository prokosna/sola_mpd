import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { addUrisToPlaylistUseCase } from "./addUrisToPlaylistUseCase.js";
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

describe("addUrisToPlaylistUseCase", () => {
	it("adds each URI to the named playlist sequentially", async () => {
		const commands: Array<{ name: string; uri: string }> = [];
		const mpdClient = makeMpdClient((req) => {
			if (req.command?.case === "playlistadd") {
				commands.push({
					name: req.command.value.name,
					uri: req.command.value.uri,
				});
			}
			return makeMpdResponse({});
		});

		const result = await addUrisToPlaylistUseCase({
			name: "Jazz",
			uris: ["1.flac", "2.flac"],
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({ added: 2 });
		expect(commands).toEqual([
			{ name: "Jazz", uri: "1.flac" },
			{ name: "Jazz", uri: "2.flac" },
		]);
	});

	it("reports partial progress and failing URI when playlistadd fails", async () => {
		const error = new Error("invalid uri");
		const mpdClient = makeMpdClient((req) => {
			if (
				req.command?.case === "playlistadd" &&
				req.command.value.uri === "missing.flac"
			) {
				throw error;
			}
			return makeMpdResponse({});
		});

		const result = await addUrisToPlaylistUseCase({
			name: "Jazz",
			uris: ["ok.flac", "missing.flac", "skipped.flac"],
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({
			added: 1,
			failure: { uri: "missing.flac", error },
		});
		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
	});

	it("returns added=0 without calling MPD when uris is empty", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		const result = await addUrisToPlaylistUseCase({
			name: "Jazz",
			uris: [],
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({ added: 0 });
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			addUrisToPlaylistUseCase({
				name: "Jazz",
				uris: ["a.flac"],
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
