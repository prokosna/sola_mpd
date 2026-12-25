import type { MpdStats } from "@sola_mpd/shared/src/models/mpd/mpd_stats_pb.js";
import type { MpdDeps } from "../types/mpdDeps.js";
import {
	executeMpdCommand,
	UnexpectedMpdResponseError,
} from "./executeMpdCommand.js";
import { resolveCurrentMpdProfile } from "./resolveCurrentMpdProfile.js";

export async function getMpdStatsUseCase(
	input: { profileName?: string } & MpdDeps,
): Promise<MpdStats | undefined> {
	const { mpdClient, mpdProfileStateRepository, profileName } = input;
	const profile = resolveCurrentMpdProfile(
		mpdProfileStateRepository,
		profileName,
	);
	const res = await executeMpdCommand(mpdClient, profile, {
		case: "stats",
		value: {},
	});
	if (res.command?.case !== "stats") {
		throw new UnexpectedMpdResponseError("stats");
	}
	return res.command.value.stats;
}
