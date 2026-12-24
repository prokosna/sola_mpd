import { create } from "@bufbuild/protobuf";
import { SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { clipboardAtom } from "../atoms/clipboardAtom";
import { copySongsToClipboardActionAtom } from "./copySongsToClipboardActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const songs = [create(SongSchema, { path: "a" })];

function setup(writeText: (text: string) => Promise<void>) {
	const store = createStore();
	store.set(clipboardAtom, { writeText });
	return store;
}

beforeEach(() => {
	vi.mocked(showNotification).mockClear();
});

describe("copySongsToClipboardActionAtom", () => {
	it("writes the songs and notifies success", async () => {
		const writeText = vi.fn().mockResolvedValue(undefined);
		const store = setup(writeText);

		await store.set(copySongsToClipboardActionAtom, { songs, columns: [] });

		expect(writeText).toHaveBeenCalledOnce();
		expect(showNotification).toHaveBeenCalledExactlyOnceWith({
			status: "success",
			title: "Copied songs",
			description: "1 songs have been copied to the clipboard.",
		});
	});

	it("notifies an error when copying fails", async () => {
		const store = setup(vi.fn().mockRejectedValue(new Error("denied")));

		await store.set(copySongsToClipboardActionAtom, { songs, columns: [] });

		expect(showNotification).toHaveBeenCalledExactlyOnceWith({
			status: "error",
			title: "Failed to copy songs",
			description: "Error: denied",
		});
	});
});
