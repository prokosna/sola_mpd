import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import { queryLibrarySqlUseCase } from "./queryLibrarySqlUseCase.js";
import { NoCurrentMpdProfileError } from "./resolveCurrentMpdProfile.js";
import {
	makeLibraryIndex,
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
	makeProfile,
} from "./testHelpers.js";

function setup() {
	const profile = makeProfile();
	const repo = makeMpdProfileStateRepository();
	vi.mocked(repo.get).mockReturnValue(
		create(MpdProfileStateSchema, {
			profiles: [profile],
			currentProfile: profile,
		}),
	);
	const mpdClient = makeMpdClient(() =>
		makeMpdResponse({
			command: { case: "listAllSongs", value: { songs: [] } },
		}),
	);
	const sqlResult = {
		columns: ["artist", "cnt"],
		rows: [["Miles Davis", 5]],
		row_count: 1,
		truncated: false,
	};
	const index = makeLibraryIndex({
		querySql: vi.fn(() => sqlResult),
	});
	return {
		repo,
		mpdClient,
		index,
		libraryIndexRegistry: makeLibraryIndexRegistry(index),
		sqlResult,
	};
}

describe("queryLibrarySqlUseCase", () => {
	it("validates SELECT SQL, refreshes index, and delegates to index.querySql", async () => {
		const { repo, mpdClient, index, libraryIndexRegistry, sqlResult } = setup();

		const result = await queryLibrarySqlUseCase({
			sql: "SELECT artist, COUNT(*) AS cnt FROM songs WHERE genre = ? GROUP BY artist",
			params: ["Jazz"],
			rowLimit: 50,
			mpdClient,
			mpdProfileStateRepository: repo,
			libraryIndexRegistry,
		});

		expect(result).toEqual(sqlResult);
		expect(index.refreshIfNeeded).toHaveBeenCalledOnce();
		expect(index.querySql).toHaveBeenCalledWith(
			"SELECT artist, COUNT(*) AS cnt FROM songs WHERE genre = ? GROUP BY artist",
			["Jazz"],
			50,
		);
	});

	it("rejects non-SELECT statements before calling MPD or the index", async () => {
		const { repo, mpdClient, index, libraryIndexRegistry } = setup();

		await expect(
			queryLibrarySqlUseCase({
				sql: "DELETE FROM songs",
				params: [],
				rowLimit: 10,
				mpdClient,
				mpdProfileStateRepository: repo,
				libraryIndexRegistry,
			}),
		).rejects.toThrow("Only SELECT / WITH / EXPLAIN statements are allowed");
		expect(mpdClient.execute).not.toHaveBeenCalled();
		expect(index.querySql).not.toHaveBeenCalled();
	});

	it("rejects empty SQL before calling MPD", async () => {
		const { repo, mpdClient, libraryIndexRegistry } = setup();

		await expect(
			queryLibrarySqlUseCase({
				sql: "   -- comment only",
				params: [],
				rowLimit: 10,
				mpdClient,
				mpdProfileStateRepository: repo,
				libraryIndexRegistry,
			}),
		).rejects.toThrow("SQL query is empty.");
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("throws NoCurrentMpdProfileError when no default profile is configured", async () => {
		const { mpdClient, libraryIndexRegistry } = setup();

		await expect(
			queryLibrarySqlUseCase({
				sql: "SELECT 1",
				params: [],
				rowLimit: 10,
				mpdClient,
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				libraryIndexRegistry,
			}),
		).rejects.toThrow(NoCurrentMpdProfileError);
	});
});
