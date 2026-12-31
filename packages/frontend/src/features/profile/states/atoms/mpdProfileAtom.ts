import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { atom, type Getter } from "jotai";
import { atomWithDefault } from "jotai/utils";
import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { LoadError } from "../../../error_notification/types/LoadError";

import { mpdProfileStateRepositoryAtom } from "./mpdProfileStateRepositoryAtom";
import { selectedProfileNameAtom } from "./selectedProfileNameAtom";

export async function loadMpdProfileState(
	get: Getter,
): Promise<MpdProfileState> {
	const repository = get(mpdProfileStateRepositoryAtom);
	const state = await repository.fetch();
	return state;
}

export const mpdProfileStateAsyncAtom = atomWithDefault<
	Promise<MpdProfileState> | MpdProfileState
>(loadMpdProfileState);

export const mpdProfileStateAtom = atomWithSync(mpdProfileStateAsyncAtom, {
	toError: (cause) =>
		new LoadError({
			title: "Could not load MPD profiles",
			notificationId: "mpd-profiles-load-error",
			cause,
		}),
});

// Selection is per-device, the default is per-workspace (server). The
// device's choice wins when it still names a profile that exists; a
// deleted-elsewhere server default falls back to the first remaining
// profile so the UI never points at a profile that no longer exists.
export const currentMpdProfileAtom = atom((get) => {
	const profileState = get(mpdProfileStateAtom);
	if (profileState === undefined) {
		return undefined;
	}

	const selectedProfileName = get(selectedProfileNameAtom);
	const selectedProfile = profileState.profiles.find(
		(profile) => profile.name === selectedProfileName,
	);
	if (selectedProfile !== undefined) {
		return selectedProfile;
	}

	const defaultProfile = profileState.profiles.find(
		(profile) => profile.name === profileState.currentProfile?.name,
	);
	if (defaultProfile !== undefined) {
		return defaultProfile;
	}

	return profileState.profiles[0];
});
