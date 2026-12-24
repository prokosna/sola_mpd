import { create } from "@bufbuild/protobuf";
import {
	Song_MetadataTag,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";

import { SongTableKeyType } from "../types/songTableTypes";
import {
	buildSongTableContextMenuSections,
	getSongTableContextMenuAdd,
	getSongTableContextMenuAddToPlaylist,
	getSongTableContextMenuCopy,
	getSongTableContextMenuEditColumns,
	getSongTableContextMenuReplace,
	getSongTableContextMenuResetLayout,
	getSongTableContextMenuSimilarSongs,
} from "./songTableMenuItem";

const songA = create(SongSchema, { path: "/a.mp3" });
const songB = create(SongSchema, { path: "/b.mp3" });
const columns = [
	{ tag: Song_MetadataTag.TITLE, widthFlex: 100, isSortDesc: false },
];
const params = {
	columns,
	clickedSong: songA,
	sortedSongs: [songA, songB],
	selectedSortedSongs: [songA, songB],
};

describe("getSongTableContextMenuAdd", () => {
	it("should create a Add menu item", () => {
		const item = getSongTableContextMenuAdd(SongTableKeyType.PATH, vi.fn());
		expect(item.name).toBe("Add");
	});

	it("should pass the target songs to onAdd", () => {
		const onAdd = vi.fn();
		const item = getSongTableContextMenuAdd(SongTableKeyType.PATH, onAdd);

		item.onClick?.(params);

		expect(onAdd).toHaveBeenCalledWith([songA, songB]);
	});

	it("should do nothing without params or target songs", () => {
		const onAdd = vi.fn();
		const item = getSongTableContextMenuAdd(SongTableKeyType.PATH, onAdd);

		item.onClick?.(undefined);

		expect(onAdd).not.toHaveBeenCalled();
	});
});

describe("getSongTableContextMenuReplace", () => {
	it("should create a Replace menu item", () => {
		const item = getSongTableContextMenuReplace(SongTableKeyType.PATH, vi.fn());
		expect(item.name).toBe("Replace");
	});

	it("should pass the target songs to onReplace", () => {
		const onReplace = vi.fn();
		const item = getSongTableContextMenuReplace(
			SongTableKeyType.PATH,
			onReplace,
		);

		item.onClick?.(params);

		expect(onReplace).toHaveBeenCalledWith([songA, songB]);
	});

	it("should do nothing without params or target songs", () => {
		const onReplace = vi.fn();
		const item = getSongTableContextMenuReplace(
			SongTableKeyType.PATH,
			onReplace,
		);

		item.onClick?.(undefined);

		expect(onReplace).not.toHaveBeenCalled();
	});
});

describe("getSongTableContextMenuAddToPlaylist", () => {
	it("should create a Add to Playlist menu item", () => {
		const item = getSongTableContextMenuAddToPlaylist(
			SongTableKeyType.PATH,
			vi.fn(),
		);
		expect(item.name).toBe("Add to Playlist");
	});

	it("should pass the target songs to onAddToPlaylist", () => {
		const onAddToPlaylist = vi.fn();
		const item = getSongTableContextMenuAddToPlaylist(
			SongTableKeyType.PATH,
			onAddToPlaylist,
		);

		item.onClick?.(params);

		expect(onAddToPlaylist).toHaveBeenCalledWith([songA, songB]);
	});

	it("should do nothing without params or target songs", () => {
		const onAddToPlaylist = vi.fn();
		const item = getSongTableContextMenuAddToPlaylist(
			SongTableKeyType.PATH,
			onAddToPlaylist,
		);

		item.onClick?.(undefined);

		expect(onAddToPlaylist).not.toHaveBeenCalled();
	});
});

describe("getSongTableContextMenuCopy", () => {
	it("should create a Copy Text menu item", () => {
		const item = getSongTableContextMenuCopy(SongTableKeyType.PATH, vi.fn());
		expect(item.name).toBe("Copy Text");
	});

	it("should copy the selected songs with the given columns", () => {
		const onCopy = vi.fn();
		const item = getSongTableContextMenuCopy(SongTableKeyType.PATH, onCopy);

		item.onClick?.(params);

		expect(onCopy).toHaveBeenCalledWith({ songs: [songA, songB], columns });
	});

	it("should do nothing without params", () => {
		const onCopy = vi.fn();
		const item = getSongTableContextMenuCopy(SongTableKeyType.PATH, onCopy);

		item.onClick?.(undefined);

		expect(onCopy).not.toHaveBeenCalled();
	});
});

describe("getSongTableContextMenuEditColumns", () => {
	it("should create an Edit Columns menu item", () => {
		const item = getSongTableContextMenuEditColumns(vi.fn());
		expect(item.name).toBe("Edit Columns");
	});

	it("should call the edit callback on click", async () => {
		const onEditColumns = vi.fn();
		const item = getSongTableContextMenuEditColumns(onEditColumns);
		await item.onClick?.(undefined);
		expect(onEditColumns).toHaveBeenCalledOnce();
	});
});

describe("getSongTableContextMenuResetLayout", () => {
	it("should create a Reset Layout menu item", () => {
		const item = getSongTableContextMenuResetLayout(vi.fn());
		expect(item.name).toBe("Reset Layout");
	});

	it("should call the reset action on click", async () => {
		const resetSongTableLayout = vi.fn();
		const item = getSongTableContextMenuResetLayout(resetSongTableLayout);
		await item.onClick?.(undefined);
		expect(resetSongTableLayout).toHaveBeenCalledTimes(1);
	});
});

describe("getSongTableContextMenuSimilarSongs", () => {
	it("should create a Similar Songs menu item", () => {
		const item = getSongTableContextMenuSimilarSongs(vi.fn());
		expect(item.name).toBe("Similar Songs");
	});

	it("should pass the clicked song", () => {
		const onShowSimilarSongs = vi.fn();
		const item = getSongTableContextMenuSimilarSongs(onShowSimilarSongs);

		item.onClick?.(params);

		expect(onShowSimilarSongs).toHaveBeenCalledWith(songA);
	});
});

describe("buildSongTableContextMenuSections", () => {
	it("should make a section of each group in order, dropping empty ones", () => {
		const editColumns = getSongTableContextMenuEditColumns(vi.fn());
		const reset = getSongTableContextMenuResetLayout(vi.fn());

		const sections = buildSongTableContextMenuSections([
			[],
			[editColumns],
			[],
			[reset],
		]);

		expect(sections).toEqual([{ items: [editColumns] }, { items: [reset] }]);
	});
});
