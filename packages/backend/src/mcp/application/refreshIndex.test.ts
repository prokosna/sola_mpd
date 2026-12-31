import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { refreshIndex } from "./refreshIndex.js";
import {
	MpdProfileNotFoundError,
	NoCurrentMpdProfileError,
} from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

describe("refreshIndex", () => {
	it("resolves the profile, retains active profiles, refreshes the index, and returns it", async () => {
		const defaultProfile = makeProfile();
		const secondProfile = create(MpdProfileSchema, {
			name: "studio",
			host: "studio.local",
			port: 6601,
		});
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [defaultProfile, secondProfile],
				currentProfile: defaultProfile,
			}),
		);
		const songs = [create(SongSchema, { path: "a.flac" })];
		const mpdClient = makeMpdClient((req) => {
			expect(req.profile).toEqual(secondProfile);
			expect(req.command?.case).toBe("listAllSongs");
			return makeMpdResponse({
				command: { case: "listAllSongs", value: { songs } },
			});
		});
		const index = makeLibraryIndex();
		const libraryIndexRegistry = makeLibraryIndexRegistry(index);

		const result = await refreshIndex({
			profileName: "studio",
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry,
		});

		expect(result).toBe(index);
		expect(libraryIndexRegistry.retainProfiles).toHaveBeenCalledWith(
			new Set(["test\0localhost:6600", "studio\0studio.local:6601"]),
		);
		expect(libraryIndexRegistry.forProfile).toHaveBeenCalledWith(
			"studio\0studio.local:6601",
		);
		expect(index.refreshIfNeeded).toHaveBeenCalledOnce();
	});

	it("throws when profile resolution fails before touching MPD or the index", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));
		const libraryIndexRegistry = makeLibraryIndexRegistry();

		await expect(
			refreshIndex({
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry,
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);

		const profile = makeProfile();
		const repo = makeMpdProfileStateRepository();
		vi.mocked(repo.get).mockReturnValue(
			create(MpdProfileStateSchema, {
				profiles: [profile],
				currentProfile: profile,
			}),
		);
		await expect(
			refreshIndex({
				profileName: "unknown",
				mpdClient,
				mpdProfileStateRepository: repo,
				libraryIndexRegistry,
			}),
		).rejects.toThrow(MpdProfileNotFoundError);
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});
});
