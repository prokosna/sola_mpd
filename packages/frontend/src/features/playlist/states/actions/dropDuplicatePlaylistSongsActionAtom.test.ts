import { describe, expect, it, vi } from "vitest";
import { showNotification } from "../../../../lib/mantine/showNotification";
import { setGlobalFilterIncludeTextActionAtom } from "../../../global_filter/states/actions/setGlobalFilterIncludeTextActionAtom";
import { playlistVisibleSongsAtom } from "../atoms/playlistSongsAtom";
import { dropDuplicatePlaylistSongsActionAtom } from "./dropDuplicatePlaylistSongsActionAtom";
import { makeSong, setupFilteredPlaylistStore } from "./testHelpers";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

describe("dropDuplicatePlaylistSongsActionAtom with Global Filter active", () => {
	it("drops visible duplicates without deleting unfiltered songs", async () => {
		const jazz1 = makeSong("jazz.flac", "Miles Davis");
		const jazz2 = makeSong("jazz.flac", "Miles Davis");
		const rock1 = makeSong("rock.flac", "Nirvana");
		const rock2 = makeSong("rock.flac", "Nirvana");

		const { store, commandBulk } = await setupFilteredPlaylistStore([
			jazz1,
			jazz2,
			rock1,
			rock2,
		]);
		store.set(setGlobalFilterIncludeTextActionAtom, "nirvana");

		const visible = store.get(playlistVisibleSongsAtom) ?? [];
		await store.set(dropDuplicatePlaylistSongsActionAtom, {
			sortedSongs: visible,
			playlistName: "mix",
		});

		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({
				description:
					'1 duplicated songs have been removed from the playlist "mix".',
			}),
		);
		const commands = commandBulk.mock.calls[0]?.[0] ?? [];
		const addedUris = commands
			.slice(1)
			.map((c) =>
				c.command.case === "playlistadd" ? c.command.value.uri : "",
			);
		expect(addedUris).toEqual(["jazz.flac", "jazz.flac", "rock.flac"]);
	});

	it("reports that there was nothing to drop", async () => {
		const { store, commandBulk } = await setupFilteredPlaylistStore([
			makeSong("a.flac", "Nirvana"),
		]);

		await store.set(dropDuplicatePlaylistSongsActionAtom, {
			sortedSongs: store.get(playlistVisibleSongsAtom) ?? [],
			playlistName: "mix",
		});

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).toHaveBeenLastCalledWith(
			expect.objectContaining({ status: "info" }),
		);
	});
});
