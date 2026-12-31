import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { ConfigRepository } from "../repositories/ConfigRepository.js";

export const updateMpdProfileStateUseCase = async (
	repository: ConfigRepository<MpdProfileState>,
	value: MpdProfileState,
	mpdClient: MpdClient,
): Promise<void> => {
	repository.update(value);
	try {
		await mpdClient.pruneProfiles(value.profiles);
	} catch (err) {
		console.error("Failed to prune stale MPD profiles:", err);
	}
};
