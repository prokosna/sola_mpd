import { convertSongMetadataValueToString } from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";
import {
	displayDuration,
	normalize,
} from "@sola_mpd/shared/src/utils/stringUtils.js";

import type { GlobalFilter } from "../types/globalFilter";

/** Loose enough to accept both a `SongTableColumnView[]` and a saved search's `SongTableColumn[]`. */
type GlobalFilterTargetColumn = { tag: Song_MetadataTag };

// Match what the song table shows, so text copied from it filters back to it.
function convertSongMetadataValueToDisplayString(
	song: Song,
	tag: Song_MetadataTag,
): string {
	const value = song.metadata[tag];
	if (tag === Song_MetadataTag.TIME && value?.value.case === "floatValue") {
		return displayDuration(value.value.value.value);
	}
	return convertSongMetadataValueToString(value);
}

export function matchesGlobalFilter(
	song: Song,
	filter: GlobalFilter,
	targetColumns: GlobalFilterTargetColumn[],
): boolean {
	const columnValues = targetColumns.map((column) =>
		normalize(convertSongMetadataValueToDisplayString(song, column.tag)),
	);
	const matches = (term: string) =>
		columnValues.some((value) => value.includes(term));
	return (
		filter.includeTerms.every(matches) && !filter.excludeTerms.some(matches)
	);
}

export function filterSongsByGlobalFilter(
	songs: Song[],
	filter: GlobalFilter,
	targetColumns: GlobalFilterTargetColumn[],
): Song[] {
	if (filter.includeTerms.length === 0 && filter.excludeTerms.length === 0) {
		return songs;
	}
	return songs.filter((song) =>
		matchesGlobalFilter(song, filter, targetColumns),
	);
}

export function filterStringsByGlobalFilter(
	strings: string[],
	shouldInclude: string[],
	includeTerms: string[],
): string[] {
	if (includeTerms.length === 0) {
		return strings;
	}
	const shouldIncludeSet = new Set(shouldInclude);
	return strings.filter((str) => {
		if (shouldIncludeSet.has(str)) {
			return true;
		}
		const normalized = normalize(str);
		return includeTerms.every((term) => normalized.includes(term));
	});
}
