import { create } from "@bufbuild/protobuf";
import {
	type AdvancedSearchCommand_TextToMusicType,
	AdvancedSearchRequestSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	parseTextToMusicSearchResponse,
	type TextToMusicSearchResult,
} from "../functions/textToMusicSearch";
import type { AdvancedSearchClient } from "../services/AdvancedSearchClient";

export async function searchSongsByText(
	profile: MpdProfile,
	endpoint: string,
	client: AdvancedSearchClient,
	query: string,
	limit: number,
	textToMusicType: AdvancedSearchCommand_TextToMusicType,
): Promise<TextToMusicSearchResult> {
	const req = create(AdvancedSearchRequestSchema, {
		config: {
			endpoint,
			limit,
		},
		command: {
			case: "textToMusicSearch",
			value: {
				profile,
				query,
				textToMusicType,
			},
		},
	});
	const res = await client.command(req);
	return parseTextToMusicSearchResponse(res);
}
