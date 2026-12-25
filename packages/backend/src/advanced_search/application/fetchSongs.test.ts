import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import { fetchSongs } from "./fetchSongs.js";
import { createMpdClient, createProfile } from "./testHelpers.js";

describe("fetchSongs", () => {
	it("creates temp playlist, fetches songs, and cleans up", async () => {
		const song = create(SongSchema, { path: "music/song.mp3" });
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: {
							case: "listplaylistinfo",
							value: { songs: [song] },
						},
					}),
				)
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "rm", value: {} },
					}),
				),
		});

		const result = await fetchSongs(
			createProfile(),
			["music/song.mp3"],
			mpdClient,
		);

		expect(result).toHaveLength(1);
		expect(result[0].path).toBe("music/song.mp3");
		expect(mpdClient.executeBulk).toHaveBeenCalledTimes(1);
		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
	});

	it("returns empty array when response has unexpected command case", async () => {
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "rm", value: {} },
					}),
				)
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "rm", value: {} },
					}),
				),
		});

		const result = await fetchSongs(
			createProfile(),
			["music/song.mp3"],
			mpdClient,
		);

		expect(result).toHaveLength(0);
	});

	it("returns empty array without MPD calls for empty file paths", async () => {
		const mpdClient = createMpdClient();

		const result = await fetchSongs(createProfile(), [], mpdClient);

		expect(result).toEqual([]);
		expect(mpdClient.executeBulk).not.toHaveBeenCalled();
		expect(mpdClient.execute).not.toHaveBeenCalled();
	});

	it("removes the temp playlist and rethrows when listplaylistinfo fails", async () => {
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockRejectedValueOnce(new Error("list failed"))
				.mockResolvedValueOnce(
					create(MpdResponseSchema, { command: { case: "rm", value: {} } }),
				),
		});

		await expect(
			fetchSongs(createProfile(), ["music/song.mp3"], mpdClient),
		).rejects.toThrow("list failed");

		expect(mpdClient.execute).toHaveBeenCalledTimes(2);
		expect(vi.mocked(mpdClient.execute).mock.calls[1][0].command.case).toBe(
			"rm",
		);
	});

	it("removes the temp playlist when executeBulk fails", async () => {
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockRejectedValue(new Error("add failed")),
			execute: vi
				.fn()
				.mockResolvedValue(
					create(MpdResponseSchema, { command: { case: "rm", value: {} } }),
				),
		});

		await expect(
			fetchSongs(createProfile(), ["music/song.mp3"], mpdClient),
		).rejects.toThrow("add failed");

		expect(mpdClient.execute).toHaveBeenCalledTimes(1);
	});

	it("returns songs and logs when only the cleanup fails", async () => {
		const consoleError = vi
			.spyOn(console, "error")
			.mockImplementation(() => {});
		const song = create(SongSchema, { path: "music/song.mp3" });
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
			execute: vi
				.fn()
				.mockResolvedValueOnce(
					create(MpdResponseSchema, {
						command: { case: "listplaylistinfo", value: { songs: [song] } },
					}),
				)
				.mockRejectedValueOnce(new Error("rm failed")),
		});

		const result = await fetchSongs(
			createProfile(),
			["music/song.mp3"],
			mpdClient,
		);

		expect(result).toHaveLength(1);
		expect(consoleError).toHaveBeenCalled();
		consoleError.mockRestore();
	});
});
