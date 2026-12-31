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
	getPlayQueueContextMenuClear,
	getPlayQueueContextMenuRemove,
} from "./playQueueContextMenuItems";

function makeSong(path: string, id: string): Song {
	const song = create(SongSchema, { path });
	song.metadata[Song_MetadataTag.ID] = create(Song_MetadataValueSchema, {
		value: {
			case: "stringValue",
			value: create(StringValueSchema, { value: id }),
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

describe("getPlayQueueContextMenuRemove", () => {
	it("removes the clicked song when not in the current selection", () => {
		const onRemove = vi.fn();
		const clicked = makeSong("a.flac", "1");
		const selected = makeSong("b.flac", "2");
		const item = getPlayQueueContextMenuRemove(SongTableKeyType.ID, onRemove);

		item.onClick?.(
			makeParams({
				clickedSong: clicked,
				selectedSortedSongs: [selected],
				sortedSongs: [clicked, selected],
			}),
		);

		expect(onRemove).toHaveBeenCalledExactlyOnceWith([clicked]);
	});

	it("removes the current selection when the clicked song is already selected", () => {
		const onRemove = vi.fn();
		const a = makeSong("a.flac", "1");
		const b = makeSong("b.flac", "2");
		const item = getPlayQueueContextMenuRemove(SongTableKeyType.ID, onRemove);

		item.onClick?.(
			makeParams({
				clickedSong: a,
				selectedSortedSongs: [a, b],
				sortedSongs: [a, b],
			}),
		);

		expect(onRemove).toHaveBeenCalledExactlyOnceWith([a, b]);
	});

	it("no-ops when called without params", () => {
		const onRemove = vi.fn();
		const item = getPlayQueueContextMenuRemove(SongTableKeyType.ID, onRemove);

		item.onClick?.(undefined);

		expect(onRemove).not.toHaveBeenCalled();
	});
});

describe("getPlayQueueContextMenuClear", () => {
	it("clears the queue when called with params", () => {
		const onClear = vi.fn();
		const item = getPlayQueueContextMenuClear(onClear);

		item.onClick?.(makeParams({ clickedSong: makeSong("a.flac", "1") }));

		expect(onClear).toHaveBeenCalledOnce();
	});

	it("no-ops when called without params", () => {
		const onClear = vi.fn();
		const item = getPlayQueueContextMenuClear(onClear);

		item.onClick?.(undefined);

		expect(onClear).not.toHaveBeenCalled();
	});
});
