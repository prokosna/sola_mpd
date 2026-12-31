import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	type Song,
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { deviceSettingsRepositoryAtom } from "../../../common";
import { setGlobalFilterExcludeTextActionAtom } from "../../../global_filter/states/actions/setGlobalFilterExcludeTextActionAtom";
import { setGlobalFilterIncludeTextActionAtom } from "../../../global_filter/states/actions/setGlobalFilterIncludeTextActionAtom";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { playQueueSongsAtom } from "../atoms/playQueueSongsAtom";
import { reorderQueueActionAtom } from "./reorderQueueActionAtom";

function makeQueueSong(path: string, id: string): Song {
	return create(SongSchema, {
		path,
		metadata: {
			[Song_MetadataTag.ID]: create(Song_MetadataValueSchema, {
				value: {
					case: "stringValue",
					value: create(StringValueSchema, { value: id }),
				},
			}),
		},
	});
}

describe("reorderQueueActionAtom", () => {
	it("skips reordering while Global Filter is active and reorders full queue when cleared", async () => {
		const s1 = makeQueueSong("a.flac", "10");
		const s2 = makeQueueSong("b.flac", "20");
		const s3 = makeQueueSong("c.flac", "30");

		const commandBulk = vi.fn<MpdClient["commandBulk"]>(async () => undefined);
		const mpdClient: MpdClient = {
			command: vi.fn(async () =>
				create(MpdResponseSchema, {
					command: {
						case: "playlistinfo",
						value: { songs: [s1, s2, s3] },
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
		store.set(mpdClientAtom, mpdClient);

		store.get(playQueueSongsAtom);
		await new Promise((resolve) => setTimeout(resolve, 0));

		store.set(setGlobalFilterIncludeTextActionAtom, "b");
		await store.set(reorderQueueActionAtom, [s3, s2]);
		expect(commandBulk).not.toHaveBeenCalled();

		store.set(setGlobalFilterIncludeTextActionAtom, "");
		store.set(setGlobalFilterExcludeTextActionAtom, "b");
		await store.set(reorderQueueActionAtom, [s3, s2]);
		expect(commandBulk).not.toHaveBeenCalled();

		store.set(setGlobalFilterExcludeTextActionAtom, "");
		await store.set(reorderQueueActionAtom, [s1, s3, s2]);
		expect(commandBulk).toHaveBeenCalledTimes(1);
		const commands = commandBulk.mock.calls[0]?.[0] ?? [];
		expect(commands).toHaveLength(2);
		expect(commands[0]?.command).toEqual({
			case: "move",
			value: expect.objectContaining({
				from: { case: "fromId", value: "30" },
				to: "1",
			}),
		});
	});
});
