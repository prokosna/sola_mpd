import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
import {
	type Song,
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { SongTableStateSchema } from "@sola_mpd/shared/src/models/song_table_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { ROUTE_HOME_PLAYLIST } from "../../../../const/routes";
import { showNotification } from "../../../../lib/mantine/showNotification";
import { deviceSettingsRepositoryAtom } from "../../../common";
import { setGlobalFilterIncludeTextActionAtom } from "../../../global_filter/states/actions/setGlobalFilterIncludeTextActionAtom";
import { pathnameAtom } from "../../../location/states/atoms/locationAtom";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { selectedProfileNameAtom } from "../../../profile/states/atoms/selectedProfileNameAtom";
import { SongTableKeyType } from "../../../song_table";
import { songTableStateAsyncAtom } from "../../../song_table/states/atoms/songTableAtom";
import { songTableStateRepositoryAtom } from "../../../song_table/states/atoms/songTableStateRepositoryAtom";
import { selectedPlaylistAtom } from "../atoms/playlistAtom";
import {
	playlistSongsAtom,
	playlistVisibleSongsAtom,
} from "../atoms/playlistSongsAtom";
import { dropDuplicatePlaylistSongsActionAtom } from "./dropDuplicatePlaylistSongsActionAtom";
import { removePlaylistSongsActionAtom } from "./removePlaylistSongsActionAtom";
import { reorderPlaylistActionAtom } from "./reorderPlaylistActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

function makeSong(path: string, artist: string): Song {
	return create(SongSchema, {
		path,
		metadata: {
			[Song_MetadataTag.ARTIST]: create(Song_MetadataValueSchema, {
				value: {
					case: "stringValue",
					value: create(StringValueSchema, { value: artist }),
				},
			}),
		},
	});
}

async function setupFilteredPlaylistStore(playlistSongs: Song[]) {
	const commandBulk = vi.fn<MpdClient["commandBulk"]>(async () => undefined);
	const mpdClient: MpdClient = {
		command: vi.fn(async () =>
			create(MpdResponseSchema, {
				command: {
					case: "listplaylistinfo",
					value: { songs: playlistSongs },
				},
			}),
		),
		commandBulk,
	};

	const profile = create(MpdProfileSchema, {
		name: "default",
		host: "localhost",
		port: 6600,
	});

	const store = createStore();
	store.set(deviceSettingsRepositoryAtom, {
		get: () => undefined,
		set: () => {},
		remove: () => {},
		listKeys: () => [],
	});
	store.set(selectedProfileNameAtom, "default");
	store.set(
		mpdProfileStateAsyncAtom,
		create(MpdProfileStateSchema, {
			currentProfile: profile,
			profiles: [profile],
		}),
	);
	const serverState = create(SongTableStateSchema, {
		columnTags: [Song_MetadataTag.ARTIST],
	});
	store.set(songTableStateRepositoryAtom, {
		fetch: async () => serverState,
		save: async () => {},
	});
	store.set(songTableStateAsyncAtom, serverState);
	store.set(mpdClientAtom, mpdClient);
	store.set(pathnameAtom, ROUTE_HOME_PLAYLIST);
	store.set(selectedPlaylistAtom, create(PlaylistSchema, { name: "mix" }));

	store.get(playlistSongsAtom);
	store.get(playlistVisibleSongsAtom);
	await new Promise((resolve) => setTimeout(resolve, 0));
	return { store, commandBulk };
}

describe("playlist mutations with Global Filter active", () => {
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
