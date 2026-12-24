import { create, toJsonString } from "@bufbuild/protobuf";
import {
	MpdRequestSchema,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song_MetadataTag } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../../mpd";
import { buildNarrowingConditions } from "../functions/browserFilter";
import type { BrowserSelection } from "../types/browserSelection";

/**
 * Progressive faceting: a panel with no selection is narrowed by every
 * selected panel, the earliest-selected panel is shown unfiltered, and every
 * later one is narrowed only by what was selected before it — chronology
 * comes entirely from `selection`'s order, not from panel display order.
 */
export async function fetchBrowserFilterValues(
	mpdClient: MpdClient,
	profile: MpdProfile,
	filterTags: Song_MetadataTag[],
	selection: BrowserSelection,
	collator: Intl.Collator,
): Promise<Map<Song_MetadataTag, string[]>> {
	const browserFilterValuesPairs: [Song_MetadataTag, string[]][] =
		await Promise.all(
			filterTags.map(async (tag) => {
				const conditions = buildNarrowingConditions(selection, tag);

				const req = create(MpdRequestSchema, {
					profile,
					command: {
						case: "list",
						value: {
							tag,
							conditions,
						},
					},
				});
				const res = await mpdClient.command(req);
				if (res.command.case !== "list") {
					throw Error(
						`Invalid MPD response: ${toJsonString(MpdResponseSchema, res)}`,
					);
				}
				const values = res.command.value.values;
				const sortedValues = values.sort((a, b) => collator.compare(a, b));
				return [tag, sortedValues];
			}),
		);

	return new Map(browserFilterValuesPairs);
}
