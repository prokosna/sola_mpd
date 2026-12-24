import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../mpd";
import { buildAddCommands } from "../functions/songTableCommand";

export async function addSongsToQueue(
	mpdClient: MpdClient,
	songs: Song[],
	profile: MpdProfile,
): Promise<void> {
	const commands = buildAddCommands(songs, profile);
	await mpdClient.commandBulk(commands);
}
