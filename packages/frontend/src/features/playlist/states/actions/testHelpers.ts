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
import { vi } from "vitest";
import { ROUTE_HOME_PLAYLIST } from "../../../../const/routes";
import { deviceSettingsRepositoryAtom } from "../../../common";
import { pathnameAtom } from "../../../location/states/atoms/locationAtom";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { songTableStateAsyncAtom } from "../../../song_table/states/atoms/songTableAtom";
import { songTableStateRepositoryAtom } from "../../../song_table/states/atoms/songTableStateRepositoryAtom";
import {
	playlistSongsAtom,
	playlistVisibleSongsAtom,
} from "../atoms/playlistSongsAtom";
import { setSelectedPlaylistActionAtom } from "./setSelectedPlaylistActionAtom";

export function makeSong(path: string, artist: string): Song {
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

export async function setupFilteredPlaylistStore(playlistSongs: Song[]) {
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
	store.set(setSelectedProfileNameActionAtom, "default");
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
	store.set(
		setSelectedPlaylistActionAtom,
		create(PlaylistSchema, { name: "mix" }),
	);

	store.get(playlistSongsAtom);
	store.get(playlistVisibleSongsAtom);
	await new Promise((resolve) => setTimeout(resolve, 0));
	return { store, commandBulk };
}
