import { create } from "@bufbuild/protobuf";
import { MpdProfileStateSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { PlaylistSchema } from "@sola_mpd/shared/src/models/playlist_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { mpdProfileStateAsyncAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { selectedPlaylistAtom } from "../atoms/playlistAtom";
import { deletePlaylistActionAtom } from "./deletePlaylistActionAtom";
import { setSelectedPlaylistActionAtom } from "./setSelectedPlaylistActionAtom";
import { setupFilteredPlaylistStore } from "./testHelpers";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

describe("deletePlaylistActionAtom", () => {
	beforeEach(() => {
		vi.mocked(showNotification).mockClear();
	});

	it("deselects the playlist, deletes it and notifies", async () => {
		const { store } = await setupFilteredPlaylistStore([]);

		await store.set(deletePlaylistActionAtom, "mix");

		expect(store.get(selectedPlaylistAtom)).toBeUndefined();
		expect(store.get(mpdClientAtom).command).toHaveBeenLastCalledWith(
			expect.objectContaining({
				command: expect.objectContaining({ case: "rm" }),
			}),
		);
		expect(showNotification).toHaveBeenCalledExactlyOnceWith({
			status: "success",
			title: "Playlist successfully deleted",
			description: 'Playlist "mix" has been deleted.',
		});
	});

	it("does nothing without a current profile", async () => {
		const { store } = await setupFilteredPlaylistStore([]);
		const selected = store.get(selectedPlaylistAtom);
		const { command } = store.get(mpdClientAtom);
		vi.mocked(command).mockClear();
		const previousProfileState = store.get(mpdProfileStateAsyncAtom);
		store.set(mpdProfileStateAsyncAtom, create(MpdProfileStateSchema, {}));

		await store.set(deletePlaylistActionAtom, "mix");

		expect(store.get(selectedPlaylistAtom)).toBeUndefined();
		store.set(mpdProfileStateAsyncAtom, previousProfileState);
		expect(store.get(selectedPlaylistAtom)).toBe(selected);
		expect(command).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});

	it("keeps another playlist selected", async () => {
		const { store } = await setupFilteredPlaylistStore([]);
		const selected = create(PlaylistSchema, { name: "mix" });
		store.set(setSelectedPlaylistActionAtom, selected);

		await store.set(deletePlaylistActionAtom, "other");

		expect(store.get(selectedPlaylistAtom)).toBe(selected);
	});

	it("rejects without a success notification when the delete fails", async () => {
		const { store } = await setupFilteredPlaylistStore([]);
		vi.mocked(store.get(mpdClientAtom).command).mockRejectedValueOnce(
			new Error("no such playlist"),
		);

		await expect(store.set(deletePlaylistActionAtom, "mix")).rejects.toThrow(
			"no such playlist",
		);

		expect(store.get(selectedPlaylistAtom)).toBeUndefined();
		expect(showNotification).not.toHaveBeenCalled();
	});
});
