import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { addUrisToQueueUseCase } from "./addUrisToQueueUseCase.js";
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

describe("addUrisToQueueUseCase", () => {
	it("adds every URI sequentially and reports the total added", async () => {
		const addedUris: string[] = [];
		const mpdClient = makeMpdClient((req) => {
			if (req.command?.case === "add") {
				addedUris.push(req.command.value.uri);
			}
			return makeMpdResponse({});
		});

		const result = await addUrisToQueueUseCase({
			uris: ["a.flac", "b.flac"],
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({ added: 2 });
		expect(addedUris).toEqual(["a.flac", "b.flac"]);
	});

	it("returns partial added count and the failing URI on mid-batch error", async () => {
		const error = new Error("not found");
		const mpdClient = makeMpdClient((req) => {
			if (req.command?.case === "add" && req.command.value.uri === "bad.flac") {
				throw error;
			}
			return makeMpdResponse({});
		});

		const result = await addUrisToQueueUseCase({
			uris: ["good.flac", "bad.flac", "never.flac"],
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
		});

		expect(result).toEqual({
			added: 1,
			failure: { uri: "bad.flac", error },
		});
		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
	});

	it("returns added=0 without calling MPD when uris is empty", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		const result = await addUrisToQueueUseCase({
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
			addUrisToQueueUseCase({
				uris: ["a.flac"],
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
