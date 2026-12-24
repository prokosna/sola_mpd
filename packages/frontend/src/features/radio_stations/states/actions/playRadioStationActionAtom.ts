import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { playRadioStation } from "../../functions/radioStationCommand";

export const playRadioStationActionAtom = atom(
	null,
	async (get, _set, station: RadioStation) => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		if (mpdClient === undefined || profile === undefined) {
			return;
		}
		try {
			await playRadioStation(mpdClient, profile, station);
		} catch (error) {
			console.error(error);
			showNotification({
				title: "Could not play the radio station",
				description: error instanceof Error ? error.message : String(error),
				status: "error",
			});
		}
	},
);
