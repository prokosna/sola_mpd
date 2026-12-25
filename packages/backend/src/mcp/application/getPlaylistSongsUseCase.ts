import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function getPlaylistSongsUseCase(
	input: { name: string } & MpdDeps & { profileName?: string },
): Promise<Song[]> {
	const profile = resolveCurrentMpdProfile(
		input.mpdProfileStateRepository,
		input.profileName,
	);
	const res = await executeMpdCommand(input.mpdClient, profile, {
		case: "listplaylistinfo",
		value: { name: input.name },
	});
	if (res.command?.case !== "listplaylistinfo") {
		throw new UnexpectedMpdResponseError("listplaylistinfo");
	}
	return res.command.value.songs;
}
