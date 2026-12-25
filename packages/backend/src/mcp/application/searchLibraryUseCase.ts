import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import {
	buildSearchConditions,
	type SimpleFilter,
} from "../functions/buildSearchConditions.js";
import {
	mapSortKeyToMetadataTag,
	type SearchSortKey,
} from "../functions/mapSortKeyToMetadataTag.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export class SearchFilterRequiredError extends Error {
	constructor() {
		super(
			"library_search requires at least one filter key. Use library_query_sql for unfiltered analytical queries.",
		);
		this.name = "SearchFilterRequiredError";
	}
}

export async function searchLibraryUseCase(
	input: {
		filter: SimpleFilter;
		limit: number;
		offset: number;
		sort?: SearchSortKey;
		sortDescending?: boolean;
	} & MpdDeps & { profileName?: string },
): Promise<Song[]> {
	const { limit, offset } = input;
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const conditions = buildSearchConditions(input.filter);
	if (conditions.length === 0) {
		throw new SearchFilterRequiredError();
	}
	const res = await executeMpdCommand(input.mpdClient, profile, {
		case: "search",
		value: {
			conditions,
			sort: {
				tag: mapSortKeyToMetadataTag(input.sort),
				descending: input.sortDescending ?? false,
			},
			window: { start: offset, end: offset + limit },
		},
	});
	if (res.command?.case !== "search") {
		throw new UnexpectedMpdResponseError("search");
	}
	return res.command.value.songs;
}
