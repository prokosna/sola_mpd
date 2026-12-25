import type { MpdPlayerStatus } from "@sola_mpd/shared/src/models/mpd/mpd_player_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import { executeMpdCommand } from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function getMpdStatusUseCase(
	input: { profileName?: string } & MpdDeps,
): Promise<{
	status: MpdPlayerStatus | undefined;
	currentSong: Song | undefined;
}> {
	const { mpdClient, mpdProfileStateRepository, profileName } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		profileName,
	);
	const [statusRes, currentRes] = await Promise.all([
		executeMpdCommand(mpdClient, profile, { case: "status", value: {} }),
		executeMpdCommand(mpdClient, profile, { case: "currentsong", value: {} }),
	]);
	const status =
		statusRes.command?.case === "status"
			? statusRes.command.value.status
			: undefined;
	const currentSong =
		currentRes.command?.case === "currentsong"
			? currentRes.command.value.song
			: undefined;
	return { status, currentSong };
}
