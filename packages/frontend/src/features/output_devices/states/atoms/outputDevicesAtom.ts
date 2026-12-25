import { atom } from "jotai";
import { atomWithRefresh } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { LoadError } from "../../../error_notification/types/LoadError";
import { mpdClientAtom } from "../../../mpd/states/atoms/mpdClientAtom";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { fetchOutputDevices } from "../../application/fetchOutputDevices";

export const outputDevicesAsyncAtom = atomWithRefresh(async (get) => {
	const mpdClient = get(mpdClientAtom);
	const profile = get(currentMpdProfileAtom);

	if (profile === undefined) {
		return undefined;
	}

	return await fetchOutputDevices(mpdClient, profile);
});

export const outputDevicesAtom = atomWithSync(outputDevicesAsyncAtom, {
	toError: (cause) =>
		new LoadError({ title: "Could not load output devices", cause }),
	// The previous profile's devices must not stay listed.
	clearOnFailure: true,
});

export const enabledOutputDeviceAtom = atom((get) =>
	get(outputDevicesAtom)?.find((device) => device.isEnabled),
);
