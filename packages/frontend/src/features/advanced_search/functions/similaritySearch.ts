import { toJsonString } from "@bufbuild/protobuf";
import {
	type AdvancedSearchResponse,
	AdvancedSearchResponseSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";

export type SimilaritySearchResult =
	| { kind: "songs"; songs: Song[] }
	| { kind: "error"; message: string };

export function parseSimilaritySearchResponse(
	res: AdvancedSearchResponse,
): SimilaritySearchResult {
	if (res.command.case === "error") {
		return { kind: "error", message: res.command.value };
	}
	if (res.command.case !== "similaritySearch") {
		throw Error(
			`Invalid AdvancedSearch response: ${toJsonString(AdvancedSearchResponseSchema, res)}`,
		);
	}
	return { kind: "songs", songs: res.command.value.songList?.songs ?? [] };
}
