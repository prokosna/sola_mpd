import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../../mpd";
import type { BrowserSelection } from "../types/browserSelection";
import { fetchBrowserFilterValues } from "./fetchBrowserFilterValues";

describe("fetchBrowserFilterValues", () => {
	const profile = create(MpdProfileSchema, {
		name: "test",
		host: "localhost",
		port: 6600,
	});
	const collator = new Intl.Collator("en");

	function createMockMpdClient(): MpdClient {
		return {
			command: vi.fn(async () =>
				create(MpdResponseSchema, {
					command: { case: "list", value: { values: ["b", "a"] } },
				}),
			),
			commandBulk: vi.fn(),
		};
	}

	it("applies no conditions to the earliest-selected panel", async () => {
		const client = createMockMpdClient();
		const selection: BrowserSelection = [
			{ tag: Song_MetadataTag.ARTIST, values: ["Beatles"] },
		];
		await fetchBrowserFilterValues(
			client,
			profile,
			[Song_MetadataTag.ARTIST],
			selection,
			collator,
		);
		const req = (client.command as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(req.command.value.conditions).toHaveLength(0);
	});

	it("narrows a later-selected panel by everything selected before it, not after", async () => {
		const client = createMockMpdClient();
		const selection: BrowserSelection = [
			{ tag: Song_MetadataTag.ARTIST, values: ["Beatles"] },
			{ tag: Song_MetadataTag.GENRE, values: ["Rock"] },
		];
		await fetchBrowserFilterValues(
			client,
			profile,
			[Song_MetadataTag.GENRE],
			selection,
			collator,
		);
		const req = (client.command as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(req.command.value.conditions).toHaveLength(1);
		expect(req.command.value.conditions[0].tag).toBe(Song_MetadataTag.ARTIST);
	});

	it("narrows an unselected panel by every selected panel", async () => {
		const client = createMockMpdClient();
		const selection: BrowserSelection = [
			{ tag: Song_MetadataTag.ARTIST, values: ["Beatles"] },
			{ tag: Song_MetadataTag.GENRE, values: ["Rock"] },
		];
		await fetchBrowserFilterValues(
			client,
			profile,
			[Song_MetadataTag.ALBUM],
			selection,
			collator,
		);
		const req = (client.command as ReturnType<typeof vi.fn>).mock.calls[0][0];
		expect(req.command.value.conditions).toHaveLength(2);
	});

	it("sorts the returned values with the given collator", async () => {
		const client = createMockMpdClient();
		const result = await fetchBrowserFilterValues(
			client,
			profile,
			[Song_MetadataTag.ARTIST],
			[],
			collator,
		);
		expect(result.get(Song_MetadataTag.ARTIST)).toEqual(["a", "b"]);
	});
});
