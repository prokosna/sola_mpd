import type {
	MpdProfile,
	MpdProfileState,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";

export function listMpdProfiles(
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>,
): MpdProfile[] {
	return mpdProfileStateRepository.get().profiles;
}
