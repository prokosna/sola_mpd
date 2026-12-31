import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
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
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { deviceSettingsRepositoryAtom } from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { removeQueueSongsActionAtom } from "./removeQueueSongsActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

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

async function setup(options?: {
	mpdClient?: Partial<MpdClient>;
	hasProfile?: boolean;
}) {
	const hasProfile = options?.hasProfile ?? true;
	const profile = create(MpdProfileSchema, { name: "default" });
	const store = createStore();
	store.set(deviceSettingsRepositoryAtom, {
		get: () => undefined,
		set: () => {},
		remove: () => {},
		listKeys: () => [],
	});
	if (hasProfile) {
		store.set(setSelectedProfileNameActionAtom, "default");
		store.set(
			mpdProfileStateAsyncAtom,
			create(MpdProfileStateSchema, {
				currentProfile: profile,
				profiles: [profile],
			}),
		);
	} else {
		store.set(
			mpdProfileStateAsyncAtom,
			create(MpdProfileStateSchema, { profiles: [] }),
		);
	}
	const commandBulk = vi.fn<MpdClient["commandBulk"]>(async () => undefined);
	store.set(mpdClientAtom, {
		commandBulk,
		...options?.mpdClient,
	} as MpdClient);
	await new Promise((resolve) => setTimeout(resolve, 0));
	return { store, commandBulk };
}

beforeEach(() => {
	vi.mocked(showNotification).mockClear();
});

describe("removeQueueSongsActionAtom", () => {
	it("notifies success after removing songs from the queue", async () => {
		const { store, commandBulk } = await setup();

		await store.set(removeQueueSongsActionAtom, [
			makeQueueSong("a.flac", "1"),
			makeQueueSong("b.flac", "2"),
		]);

		expect(commandBulk).toHaveBeenCalledOnce();
		expect(showNotification).toHaveBeenCalledExactlyOnceWith({
			status: "success",
			title: "Songs successfully removed",
			description: "2 songs have been removed from the play queue.",
		});
	});

	it("does not notify or run MPD command when profile is undefined", async () => {
		const { store, commandBulk } = await setup({ hasProfile: false });

		await store.set(removeQueueSongsActionAtom, [makeQueueSong("a.flac", "1")]);

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("does not notify or run MPD command when songs is empty", async () => {
		const { store, commandBulk } = await setup();

		await store.set(removeQueueSongsActionAtom, []);

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("does not notify success when MPD fails", async () => {
		const { store } = await setup({
			mpdClient: {
				commandBulk: vi.fn().mockRejectedValue(new Error("ACK")),
			},
		});

		await expect(
			store.set(removeQueueSongsActionAtom, [makeQueueSong("a.flac", "1")]),
		).rejects.toThrow("ACK");
		expect(showNotification).not.toHaveBeenCalled();
	});
});
