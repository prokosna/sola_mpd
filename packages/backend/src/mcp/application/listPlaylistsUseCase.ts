import type { Playlist } from "@sola_mpd/shared/src/models/playlist_pb.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function listPlaylistsUseCase(
	input: MpdDeps & { profileName?: string },
): Promise<Playlist[]> {
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const res = await executeMpdCommand(input.mpdClient, profile, {
		case: "listplaylists",
		value: {},
	});
	if (res.command?.case !== "listplaylists") {
		throw new UnexpectedMpdResponseError("listplaylists");
	}
	return res.command.value.playlists;
}
