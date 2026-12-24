import { create } from "@bufbuild/protobuf";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";
import { appendAllSongsFastChunk } from "./allSongsFastLoading";

describe("appendAllSongsFastChunk", () => {
	const song = (path: string) => create(SongSchema, { path });
	const progress = { songs: [song("a")], offset: 1, hasMore: true };

	it("appends a full chunk and keeps going", () => {
		const next = appendAllSongsFastChunk(progress, [song("b")], 1);
		expect(next.songs.map((s) => s.path)).toEqual(["a", "b"]);
		expect(next.offset).toBe(2);
		expect(next.hasMore).toBe(true);
	});

	it("stops after a short chunk", () => {
		expect(appendAllSongsFastChunk(progress, [], 1).hasMore).toBe(false);
	});
});
