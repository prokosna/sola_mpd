import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import {
	type Song,
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import type { SongTableColumn } from "@sola_mpd/shared/src/models/song_table_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { SongTableContextMenuItemParams } from "../../song_table/types/songTableTypes";
import { SongTableKeyType } from "../../song_table/types/songTableTypes";
import {
	getSongTableContextMenuClear,
	getSongTableContextMenuDropDuplicates,
	getSongTableContextMenuRemove,
} from "./playlistContextMenuItems";

function makeSong(path: string): Song {
	const song = create(SongSchema, { path });
	song.metadata[Song_MetadataTag.ID] = create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value: path }),
		},
	});
	return song;
}

function makeParams(overrides: {
	clickedSong: Song;
	selectedSortedSongs?: Song[];
	sortedSongs?: Song[];
}): SongTableContextMenuItemParams {
	return {
		columns: [] as SongTableColumn[],
		clickedSong: overrides.clickedSong,
		sortedSongs: overrides.sortedSongs ?? [overrides.clickedSong],
		selectedSortedSongs: overrides.selectedSortedSongs ?? [],
	};
}

describe("getSongTableContextMenuRemove", () => {
	it("removes the clicked song when not in the current selection", () => {
		const onRemove = vi.fn();
		const clicked = makeSong("a");
		const selected = makeSong("b");
		const item = getSongTableContextMenuRemove(
			SongTableKeyType.PATH,
			"playlist-1",
			onRemove,
		);

		item.onClick?.(
			makeParams({
				clickedSong: clicked,
				selectedSortedSongs: [selected],
				sortedSongs: [clicked, selected],
			}),
		);

		expect(onRemove).toHaveBeenCalledExactlyOnceWith({
			targetSongs: [clicked],
			playlistName: "playlist-1",
			songTableKeyType: SongTableKeyType.PATH,
		});
	});

	it("removes the current selection when the clicked song is already selected", () => {
		const onRemove = vi.fn();
		const a = makeSong("a");
		const b = makeSong("b");
		const item = getSongTableContextMenuRemove(
			SongTableKeyType.PATH,
			"playlist",
			onRemove,
		);

		item.onClick?.(
			makeParams({
				clickedSong: a,
				selectedSortedSongs: [a, b],
				sortedSongs: [a, b],
			}),
		);

		expect(onRemove.mock.calls[0]?.[0]?.targetSongs).toEqual([a, b]);
	});

	it("no-ops when called without params", () => {
		const onRemove = vi.fn();
		const item = getSongTableContextMenuRemove(
			SongTableKeyType.PATH,
			"p",
			onRemove,
		);

		item.onClick?.(undefined);

		expect(onRemove).not.toHaveBeenCalled();
	});
});

describe("getSongTableContextMenuClear", () => {
	it("clears the named playlist", () => {
		const onClear = vi.fn();
		const item = getSongTableContextMenuClear("my-playlist", onClear);

		item.onClick?.(makeParams({ clickedSong: makeSong("a") }));

		expect(onClear).toHaveBeenCalledExactlyOnceWith("my-playlist");
	});
});

describe("getSongTableContextMenuDropDuplicates", () => {
	it("passes the listed songs", () => {
		const onDrop = vi.fn();
		const a = makeSong("a");
		const item = getSongTableContextMenuDropDuplicates("p", onDrop);

		item.onClick?.(makeParams({ clickedSong: a, sortedSongs: [a] }));

		expect(onDrop).toHaveBeenCalledExactlyOnceWith({
			sortedSongs: [a],
			playlistName: "p",
		});
	});

	it("no-ops on empty sortedSongs or without params", () => {
		const onDrop = vi.fn();
		const item = getSongTableContextMenuDropDuplicates("p", onDrop);

		item.onClick?.(makeParams({ clickedSong: makeSong("a"), sortedSongs: [] }));
		item.onClick?.(undefined);

		expect(onDrop).not.toHaveBeenCalled();
	});
});
