import { create } from "@bufbuild/protobuf";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { deviceSettingsRepositoryAtom } from "../../../common";
import type { MpdClient } from "../../../mpd";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { setSelectedProfileNameActionAtom } from "../../../profile/states/actions/setSelectedProfileNameActionAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { addSongsToPlaylistActionAtom } from "./addSongsToPlaylistActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

async function setup(mpdClient?: Partial<MpdClient>, withProfile = true) {
	const profile = create(MpdProfileSchema, { name: "default" });
	const store = createStore();
	store.set(deviceSettingsRepositoryAtom, {
		get: () => undefined,
		set: () => {},
		remove: () => {},
		listKeys: () => [],
	});
	store.set(
		setSelectedProfileNameActionAtom,
		withProfile ? "default" : undefined,
	);
	store.set(
		mpdProfileStateAsyncAtom,
		create(
			MpdProfileStateSchema,
			withProfile
				? {
						currentProfile: profile,
						profiles: [profile],
					}
				: {
						profiles: [],
					},
		),
	);
	const commandBulk = vi.fn<MpdClient["commandBulk"]>(async () => undefined);
	store.set(mpdClientAtom, { commandBulk, ...mpdClient } as MpdClient);
	await new Promise((resolve) => setTimeout(resolve, 0));
	return { store, commandBulk };
}

beforeEach(() => {
	vi.mocked(showNotification).mockClear();
});

describe("addSongsToPlaylistActionAtom", () => {
	it("notifies success after the queue or playlist is updated", async () => {
		const { store, commandBulk } = await setup();

		await store.set(addSongsToPlaylistActionAtom, {
			songs: [create(SongSchema, { path: "a" })],
			playlistName: "mix",
		});

		expect(commandBulk).toHaveBeenCalledOnce();
		expect(showNotification).toHaveBeenCalledExactlyOnceWith({
			status: "success",
			title: "Songs successfully added",
			description: "1 songs have been added to mix.",
		});
	});

	it("does not notify success when MPD fails", async () => {
		const { store } = await setup({
			commandBulk: vi.fn().mockRejectedValue(new Error("ACK")),
		});

		await expect(
			store.set(addSongsToPlaylistActionAtom, {
				songs: [create(SongSchema, { path: "a" })],
				playlistName: "mix",
			}),
		).rejects.toThrow("ACK");
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("does not notify success when profile is undefined", async () => {
		const { store, commandBulk } = await setup(undefined, false);

		await store.set(addSongsToPlaylistActionAtom, {
			songs: [create(SongSchema, { path: "a" })],
			playlistName: "mix",
		});

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("does not notify success when songs is empty", async () => {
		const { store, commandBulk } = await setup();

		await store.set(addSongsToPlaylistActionAtom, {
			songs: [],
			playlistName: "mix",
		});

		expect(commandBulk).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});
});
