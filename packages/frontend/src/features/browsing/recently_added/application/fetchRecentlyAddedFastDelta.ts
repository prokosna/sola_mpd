import { toJsonString } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../../mpd";
import { buildRecentlyAddedFastDeltaRequest } from "../functions/recentlyAddedFastFetch";

export async function fetchRecentlyAddedFastDelta(
	mpdClient: MpdClient,
	profile: MpdProfile,
	sinceTime: Date,
	offset: number,
): Promise<Song[]> {
	const res = await mpdClient.command(
		buildRecentlyAddedFastDeltaRequest(profile, sinceTime, offset),
	);
	if (res.command.case !== "search") {
		throw Error(
			`Invalid MPD response: ${toJsonString(MpdResponseSchema, res)}`,
		);
	}
	return res.command.value.songs;
}
