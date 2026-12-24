import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { addUriAndPlay, type MpdClient } from "../../mpd";

export async function addSongAndPlay(
	song: Song,
	mpdClient: MpdClient,
	profile: MpdProfile,
): Promise<void> {
	await addUriAndPlay(song.path, mpdClient, profile);
}
