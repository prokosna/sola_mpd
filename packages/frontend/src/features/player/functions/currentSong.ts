import { equals } from "@bufbuild/protobuf";
import { type Song, SongSchema } from "@sola_mpd/shared/src/models/song_pb.js";

// A stream keeps its path while its title changes, so compare every field.
export function isSameSong(a: Song | undefined, b: Song | undefined): boolean {
	if (a === undefined || b === undefined) {
		return a === b;
	}
	return equals(SongSchema, a, b);
}
