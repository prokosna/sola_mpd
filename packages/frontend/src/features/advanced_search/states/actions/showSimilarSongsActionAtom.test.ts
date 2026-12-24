import { create } from "@bufbuild/protobuf";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { similaritySearchTargetSongAtom } from "../atoms/similaritySearchAtom";
import { isSimilaritySearchModalOpenAtom } from "../atoms/similaritySearchUiAtom";
import { showSimilarSongsActionAtom } from "./showSimilarSongsActionAtom";

const refresh = vi.hoisted(() => vi.fn());

vi.mock("./refreshSimilaritySearchSongsActionAtom", async () => {
	const { atom } = await import("jotai");
	return {
		refreshSimilaritySearchSongsActionAtom: atom(null, () => refresh()),
	};
});

describe("showSimilarSongsActionAtom", () => {
	it("opens the modal for the song", () => {
		const store = createStore();
		const song = create(SongSchema, { path: "a" });

		store.set(showSimilarSongsActionAtom, song);

		expect(store.get(isSimilaritySearchModalOpenAtom)).toBe(true);
		expect(store.get(similaritySearchTargetSongAtom)).toBe(song);
		expect(refresh).toHaveBeenCalledOnce();
	});
});
