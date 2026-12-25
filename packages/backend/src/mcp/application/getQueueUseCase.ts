import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function getQueueUseCase(
	input: { limit: number; profileName?: string } & MpdDeps,
): Promise<{ total: number; songs: Song[] }> {
	const { mpdClient, mpdProfileStateRepository, limit } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		input.profileName,
	);
	const res = await executeMpdCommand(mpdClient, profile, {
		case: "playlistinfo",
		value: {},
	});
	if (res.command?.case !== "playlistinfo") {
		throw new UnexpectedMpdResponseError("playlistinfo");
	}
	const all = res.command.value.songs;
	return { total: all.length, songs: all.slice(0, limit) };
}
