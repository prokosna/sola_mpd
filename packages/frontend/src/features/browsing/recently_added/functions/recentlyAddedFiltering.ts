import {
	getSongMetadataAsNumber,
	getSongMetadataAsString,
} from "@sola_mpd/shared/src/functions/songMetadata.js";
import {
	type Song,
	Song_MetadataTag,
} from "@sola_mpd/shared/src/models/song_pb.js";
import {
	listBrowserSongMetadataTags,
	listNarrowingSelectionEntries,
} from "../../common/functions/browserFilter";
import type { BrowserSelection } from "../../common/types/browserSelection";

export function extractRecentlyAddedFilterValues(
	all_songs: Song[],
): Map<Song_MetadataTag, string[]> {
	const all_tags = listBrowserSongMetadataTags();
	const valueTimestampMap = new Map<Song_MetadataTag, Map<string, number>>();
	for (const song of all_songs) {
		const timestamp = getSongMetadataAsNumber(
			song,
			Song_MetadataTag.UPDATED_AT,
		);
		if (timestamp === undefined) {
			continue;
		}
		for (const tag of all_tags) {
			const value = getSongMetadataAsString(song, tag);
			if (value === undefined) {
				continue;
			}
			const existing = valueTimestampMap.get(tag);
			if (existing === undefined) {
				valueTimestampMap.set(tag, new Map([[value, timestamp]]));
				continue;
			}
			const existingTimestamp = existing.get(value);
			if (existingTimestamp === undefined || existingTimestamp < timestamp) {
				existing.set(value, timestamp);
			}
		}
	}

	const filterValuesMap = new Map<Song_MetadataTag, string[]>();
	for (const [tag, values] of valueTimestampMap.entries()) {
		const valuesArray = Array.from(values.keys()).sort(
			// biome-ignore lint/style/noNonNullAssertion: Must not be null.
			(a, b) => values.get(b)! - values.get(a)!,
		);
		filterValuesMap.set(tag, valuesArray);
	}

	return filterValuesMap;
}

export function createSelectionMatcher(
	entries: BrowserSelection,
): (song: Song) => boolean {
	const valueSets = entries.map((entry) => ({
		tag: entry.tag,
		values: new Set(entry.values),
	}));
	return (song) =>
		valueSets.every(({ tag, values }) =>
			values.has(getSongMetadataAsString(song, tag)),
		);
}

function listDistinctValues(songs: Song[], tag: Song_MetadataTag): string[] {
	const seen = new Set<string>();
	const values: string[] = [];
	for (const song of songs) {
		const value = getSongMetadataAsString(song, tag);
		if (value === "" || seen.has(value)) {
			continue;
		}
		seen.add(value);
		values.push(value);
	}
	return values;
}

/**
 * Fast-path counterpart to extractRecentlyAddedFilterValues. Expects songs in
 * ADDED_AT descending order and emits values in first-seen (recency) order,
 * narrowed per tag like `fetchBrowserFilterValues`.
 */
export function extractRecentlyAddedFastFilterValues(
	sortedSongs: Song[],
	filterTags: Song_MetadataTag[],
	selection: BrowserSelection,
): Map<Song_MetadataTag, string[]> {
	// Narrowing entries are always a prefix of `selection`, so panels with the
	// same prefix length share one pass over the songs.
	const matchingByPrefixLength = new Map<number, Song[]>();
	const result = new Map<Song_MetadataTag, string[]>();
	for (const tag of filterTags) {
		const narrowing = listNarrowingSelectionEntries(selection, tag);
		let matching = matchingByPrefixLength.get(narrowing.length);
		if (matching === undefined) {
			matching =
				narrowing.length === 0
					? sortedSongs
					: sortedSongs.filter(createSelectionMatcher(narrowing));
			matchingByPrefixLength.set(narrowing.length, matching);
		}
		result.set(tag, listDistinctValues(matching, tag));
	}
	return result;
}

export function sortRecentlyAddedFilterValues(
	filterValues: Map<Song_MetadataTag, string[]>,
	allSortedFilterValues: Map<Song_MetadataTag, string[]>,
): Map<Song_MetadataTag, string[]> {
	const sortedFilterValues = new Map<Song_MetadataTag, string[]>();

	for (const [tag, values] of filterValues.entries()) {
		const sortedValues = allSortedFilterValues.get(tag) ?? [];
		if (values.length === 0 || sortedValues.length === 0) {
			sortedFilterValues.set(tag, []);
			continue;
		}
		if (values.length === sortedValues.length) {
			sortedFilterValues.set(tag, sortedValues);
			continue;
		}

		const valuesSet = new Set(values);
		const filteredAndSorted = sortedValues.filter((value) =>
			valuesSet.has(value),
		);

		sortedFilterValues.set(tag, filteredAndSorted);
	}

	return sortedFilterValues;
}
