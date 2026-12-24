import { toJsonString } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../mpd";
import { buildAllSongsFastChunkRequest } from "../functions/allSongsFastFetch";

export async function fetchAllSongsFastChunk(
	mpdClient: MpdClient,
	profile: MpdProfile,
	offset: number,
	limit: number,
): Promise<Song[]> {
	const res = await mpdClient.command(
		buildAllSongsFastChunkRequest(profile, offset, limit),
	);
	if (res.command.case !== "search") {
		throw Error(
			`Invalid MPD response: ${toJsonString(MpdResponseSchema, res)}`,
		);
	}
	return res.command.value.songs;
}
