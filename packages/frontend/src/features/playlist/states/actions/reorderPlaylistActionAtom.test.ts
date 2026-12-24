import { describe, expect, it } from "vitest";
import { setGlobalFilterIncludeTextActionAtom } from "../../../global_filter/states/actions/setGlobalFilterIncludeTextActionAtom";
import { reorderPlaylistActionAtom } from "./reorderPlaylistActionAtom";
import { makeSong, setupFilteredPlaylistStore } from "./testHelpers";

describe("reorderPlaylistActionAtom with Global Filter active", () => {
	it("ignores playlist reorder while Global Filter is active", async () => {
		const a = makeSong("a.flac", "Miles Davis");
		const b = makeSong("b.flac", "Nirvana");
		const c = makeSong("c.flac", "Nirvana");

		const { store, commandBulk } = await setupFilteredPlaylistStore([a, b, c]);
		store.set(setGlobalFilterIncludeTextActionAtom, "nirvana");

		await store.set(reorderPlaylistActionAtom, {
			orderedSongs: [c, b],
			playlistName: "mix",
		});

		expect(commandBulk).not.toHaveBeenCalled();
	});
});
