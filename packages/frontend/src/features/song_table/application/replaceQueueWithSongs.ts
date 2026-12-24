import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../mpd";
import { buildReplaceQueueCommands } from "../functions/songTableCommand";

export async function replaceQueueWithSongs(
	mpdClient: MpdClient,
	songs: Song[],
	profile: MpdProfile,
): Promise<void> {
	const commands = buildReplaceQueueCommands(songs, profile);
	await mpdClient.commandBulk(commands);
}
