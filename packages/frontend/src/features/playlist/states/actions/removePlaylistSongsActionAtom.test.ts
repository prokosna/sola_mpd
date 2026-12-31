import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { showNotification } from "../../../../lib/mantine/showNotification";
import { setGlobalFilterIncludeTextActionAtom } from "../../../global_filter/states/actions/setGlobalFilterIncludeTextActionAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { SongTableKeyType } from "../../../song_table";
import { playlistVisibleSongsAtom } from "../atoms/playlistSongsAtom";
import { removePlaylistSongsActionAtom } from "./removePlaylistSongsActionAtom";
import { makeSong, setupFilteredPlaylistStore } from "./testHelpers";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

beforeEach(() => {
	vi.mocked(showNotification).mockClear();
});

describe("removePlaylistSongsActionAtom with Global Filter active", () => {
	it("removes only the targeted filtered song while preserving unfiltered songs", async () => {
		const jazz = makeSong("jazz.flac", "Miles Davis");
		const rock1 = makeSong("rock1.flac", "Nirvana");
		const rock2 = makeSong("rock2.flac", "Nirvana");
		const pop = makeSong("pop.flac", "Bjork");

		const { store, commandBulk } = await setupFilteredPlaylistStore([
			jazz,
			rock1,
			rock2,
			pop,
		]);
		store.set(setGlobalFilterIncludeTextActionAtom, "nirvana");

		const visible = store.get(playlistVisibleSongsAtom) ?? [];
		expect(visible.map((s) => s.path)).toEqual(["rock1.flac", "rock2.flac"]);

		await store.set(removePlaylistSongsActionAtom, {
			targetSongs: [visible[0]],
			playlistName: "mix",
			songTableKeyType: SongTableKeyType.INDEX_PATH,
		});

		expect(commandBulk).toHaveBeenCalledTimes(1);
		expect(showNotification).toHaveBeenCalledWith({
			status: "success",
			title: "Songs successfully removed",
			description: '1 songs have been removed from the playlist "mix".',
		});
		const commands = commandBulk.mock.calls[0]?.[0] ?? [];
		expect(commands[0]?.command.case).toBe("playlistclear");
		const addedUris = commands
			.slice(1)
			.map((c) =>
				c.command.case === "playlistadd" ? c.command.value.uri : "",
			);
		expect(addedUris).toEqual(["jazz.flac", "rock2.flac", "pop.flac"]);
	});

	it("removes only the targeted duplicate occurrence under Global Filter", async () => {
		const other = makeSong("other.flac", "Miles Davis");
		const dupFirst = makeSong("dup.flac", "Nirvana");
		const middle = makeSong("middle.flac", "Bjork");
		const dupSecond = makeSong("dup.flac", "Nirvana");

		const { store, commandBulk } = await setupFilteredPlaylistStore([
			other,
			dupFirst,
			middle,
			dupSecond,
		]);
		store.set(setGlobalFilterIncludeTextActionAtom, "nirvana");

		const visible = store.get(playlistVisibleSongsAtom) ?? [];
		expect(visible).toHaveLength(2);

		await store.set(removePlaylistSongsActionAtom, {
			targetSongs: [visible[1]],
			playlistName: "mix",
			songTableKeyType: SongTableKeyType.INDEX_PATH,
		});

		const commands = commandBulk.mock.calls[0]?.[0] ?? [];
		const addedUris = commands
			.slice(1)
			.map((c) =>
				c.command.case === "playlistadd" ? c.command.value.uri : "",
			);
		expect(addedUris).toEqual(["other.flac", "dup.flac", "middle.flac"]);
	});

	it("does not notify success when profile is undefined", async () => {
		const song = makeSong("jazz.flac", "Miles Davis");
		const { store, commandBulk } = await setupFilteredPlaylistStore([song]);
		store.set(setSelectedProfileNameActionAtom, undefined);
		store.set(
			mpdProfileStateAsyncAtom,
			create(MpdProfileStateSchema, { profiles: [] }),
		);

		await store.set(removePlaylistSongsActionAtom, {
			targetSongs: [song],
			playlistName: "mix",
			songTableKeyType: SongTableKeyType.INDEX_PATH,
		});

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("does not notify success when targetSongs is empty", async () => {
		const song = makeSong("jazz.flac", "Miles Davis");
		const { store, commandBulk } = await setupFilteredPlaylistStore([song]);

		await store.set(removePlaylistSongsActionAtom, {
			targetSongs: [],
			playlistName: "mix",
			songTableKeyType: SongTableKeyType.INDEX_PATH,
		});

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});
});
