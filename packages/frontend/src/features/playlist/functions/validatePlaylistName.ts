import type { Playlist } from "@sola_mpd/shared/src/models/playlist_pb.js";

/** The error to show for a name entered or selected, `undefined` when valid. */
export function validatePlaylistName(
	name: string,
	isNewPlaylist: boolean,
	playlists: readonly Playlist[] | undefined,
): string | undefined {
	const exists = playlists?.some((playlist) => playlist.name === name) ?? false;
	if (isNewPlaylist) {
		if (name === "") {
			return "Playlist name can't be empty.";
		}
		return exists ? "Playlist name already exists." : undefined;
	}
	if (!name) {
		return "Please select a playlist.";
	}
	return exists ? undefined : "Selected playlist doesn't exist.";
}
