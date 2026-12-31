import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { LibraryArtistSummary } from "../services/LibraryIndex.js";
import { getArtistSummaryUseCase } from "./getArtistSummaryUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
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

describe("getArtistSummaryUseCase", () => {
	it("returns found=true with the artist summary when matched", async () => {
		const summary: LibraryArtistSummary = {
			name: "Keith Jarrett",
			song_count: 30,
			album_count: 4,
			duration_seconds: 9600,
			first_added: "2025-01-01T00:00:00.000Z",
			last_added: "2026-01-01T00:00:00.000Z",
			earliest_release: "1975",
			latest_release: "2016",
			genres: ["Jazz"],
			formats: ["44100:16:2"],
		};
		const index = makeLibraryIndex({
			artistSummary: vi.fn(() => summary),
		});
		const mpdClient = makeMpdClient(() =>
			makeMpdResponse({
				command: { case: "listAllSongs", value: { songs: [] } },
			}),
		);

		const result = await getArtistSummaryUseCase({
			name: "Keith Jarrett",
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
			libraryIndexRegistry: makeLibraryIndexRegistry(index),
		});

		expect(result).toEqual({ found: true, summary });
		expect(index.findArtistCandidates).not.toHaveBeenCalled();
	});

	it("returns found=false with candidate suggestions when artist is missing", async () => {
		const index = makeLibraryIndex({
			artistSummary: vi.fn(() => undefined),
			findArtistCandidates: vi.fn(() => [
				"Keith Jarrett Trio",
				"Keith Jarrett",
			]),
		});
		const mpdClient = makeMpdClient(() =>
			makeMpdResponse({
				command: { case: "listAllSongs", value: { songs: [] } },
			}),
		);

		const result = await getArtistSummaryUseCase({
			name: "Jarrett",
			mpdClient,
			mpdProfileStateRepository: repoWithDefaultProfile(),
			libraryIndexRegistry: makeLibraryIndexRegistry(index),
		});

		expect(result).toEqual({
			found: false,
			suggestions: ["Keith Jarrett Trio", "Keith Jarrett"],
		});
		expect(index.findArtistCandidates).toHaveBeenCalledWith("Jarrett", 10);
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const mpdClient = makeMpdClient(() => makeMpdResponse({}));

		await expect(
			getArtistSummaryUseCase({
				name: "Keith Jarrett",
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
