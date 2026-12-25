import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import {
	createAddToPlaylistRequests,
	createListPlaylistRequest,
	createRemovePlaylistRequest,
	createTempPlaylistName,
} from "../functions/advancedSearchFunctions.js";

export const fetchSongs = async (
	profile: MpdProfile,
	filePaths: string[],
	mpdClient: MpdClient,
): Promise<Song[]> => {
	// MPD has no playlist to list when nothing was added to it.
	if (filePaths.length === 0) {
		return [];
	}

	const playlistName = createTempPlaylistName(Math.random());
	try {
		await mpdClient.executeBulk(
			createAddToPlaylistRequests(profile, playlistName, filePaths),
		);
		const response = await mpdClient.execute(
			createListPlaylistRequest(profile, playlistName),
		);
		return response.command?.case === "listplaylistinfo"
			? response.command.value.songs
			: [];
	} finally {
		try {
			await mpdClient.execute(
				createRemovePlaylistRequest(profile, playlistName),
			);
		} catch (err) {
			console.error(`Failed to remove temporary playlist ${playlistName}`, err);
		}
	}
};
