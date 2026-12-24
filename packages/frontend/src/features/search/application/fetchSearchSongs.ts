import { toJsonString } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Search } from "@sola_mpd/shared/src/models/search_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../mpd";
import { filterSongsByAndConditions } from "../../song_filter";
import {
	buildSearchSongsRequest,
	convertSearchToConditions,
	mergeSongsList,
} from "../functions/search";

export async function fetchSearchSongs(
	mpdClient: MpdClient,
	profile: MpdProfile,
	search: Search,
	isMpd024OrLater: boolean,
): Promise<Song[]> {
	const searchConditions = convertSearchToConditions(search, isMpd024OrLater);

	if (searchConditions.length === 0) {
		return [];
	}

	const songsList = await Promise.all(
		searchConditions.map(async (searchCondition) => {
			const req = buildSearchSongsRequest(
				profile,
				searchCondition.mpdConditions,
			);
			const res = await mpdClient.command(req);
			if (
				(res.command.case !== "search" &&
					res.command.case !== "listAllSongs") ||
				res.command.case !== req.command?.case
			) {
				throw Error(
					`Invalid MPD response: ${toJsonString(MpdResponseSchema, res)}`,
				);
			}

			return filterSongsByAndConditions(
				res.command.value.songs,
				searchCondition.nonMpdConditions,
			);
		}),
	);

	return mergeSongsList(songsList);
}
