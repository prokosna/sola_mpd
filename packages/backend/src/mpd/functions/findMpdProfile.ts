import type {
	MpdProfile,
	MpdProfileState,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

export function findMpdProfile(
	state: MpdProfileState,
	name: string,
): MpdProfile | undefined {
	return state.profiles.find((profile) => profile.name === name);
}
