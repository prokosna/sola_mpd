import { create } from "@bufbuild/protobuf";
import { StringValueSchema } from "@bufbuild/protobuf/wkt";
import {
	Song_MetadataTag,
	Song_MetadataValueSchema,
	SongSchema,
} from "@sola_mpd/shared/src/models/song_pb.js";
import { describe, expect, it } from "vitest";

import { isSameSong } from "./currentSong";

function createStream(title: string) {
	return create(SongSchema, {
		path: "https://example.com/live",
		metadata: {
			[Song_MetadataTag.TITLE]: create(Song_MetadataValueSchema, {
				value: {
					case: "stringValue",
					value: create(StringValueSchema, { value: title }),
				},
			}),
		},
	});
}

describe("isSameSong", () => {
	it("is true for equal songs and for two absent songs", () => {
		expect(isSameSong(createStream("A"), createStream("A"))).toBe(true);
		expect(isSameSong(undefined, undefined)).toBe(true);
	});

	// Regression: an ICY title change did not re-render.
	it("is false when only the title differs", () => {
		expect(isSameSong(createStream("A"), createStream("B"))).toBe(false);
	});

	it("is false when only one song is absent", () => {
		expect(isSameSong(createStream("A"), undefined)).toBe(false);
		expect(isSameSong(undefined, createStream("A"))).toBe(false);
	});
});
