import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { MpdPicture } from "../../mpd/types/mpdPicture.js";
import { SongCoverArtSourceMpdClient } from "./SongCoverArtSourceMpdClient.js";

const profile = create(MpdProfileSchema, { name: "default" });
const jpeg = new Uint8Array([0xff, 0xd8, 0xff]);
const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function setup(embedded?: MpdPicture, folder?: MpdPicture) {
	const readEmbeddedPicture = vi.fn(async () => embedded);
	const readFolderPicture = vi.fn(async () => folder);
	const source = new SongCoverArtSourceMpdClient({
		readEmbeddedPicture,
		readFolderPicture,
	} as unknown as MpdClient);
	return { source, readEmbeddedPicture, readFolderPicture };
}

describe("SongCoverArtSourceMpdClient", () => {
	it("returns the embedded picture without reading the folder", async () => {
		const { source, readFolderPicture } = setup({ data: jpeg }, { data: png });

		await expect(source.find({ profile, path: "a/b.flac" })).resolves.toEqual({
			data: jpeg,
			mimeType: "image/jpeg",
		});
		expect(readFolderPicture).not.toHaveBeenCalled();
	});

	it("falls back to the folder picture", async () => {
		const { source } = setup(undefined, { data: png });

		await expect(source.find({ profile, path: "a/b.flac" })).resolves.toEqual({
			data: png,
			mimeType: "image/png",
		});
	});

	it("skips an embedded picture of unknown type", async () => {
		const { source } = setup({ data: new Uint8Array([1]) }, { data: png });

		await expect(
			source.find({ profile, path: "a/b.flac" }),
		).resolves.toMatchObject({ mimeType: "image/png" });
	});

	it("returns undefined when there is no picture", async () => {
		const { source } = setup();

		await expect(
			source.find({ profile, path: "a/b.flac" }),
		).resolves.toBeUndefined();
	});

	it("does not ask MPD about streams", async () => {
		const { source, readEmbeddedPicture, readFolderPicture } = setup();

		await expect(
			source.find({ profile, path: "http://radio.example/live" }),
		).resolves.toBeUndefined();
		expect(readEmbeddedPicture).not.toHaveBeenCalled();
		expect(readFolderPicture).not.toHaveBeenCalled();
	});
});
