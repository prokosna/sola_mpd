import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { currentMpdProfileAtom } from "../../../profile";
import { radioStationServiceAtom } from "../atoms/radioStationServiceAtom";

export const playRadioStationActionAtom = atom(
	null,
	async (get, _set, station: RadioStation) => {
		try {
			const profile = get(currentMpdProfileAtom);
			if (profile === undefined) {
				throw new Error("No MPD profile is selected.");
			}
			await get(radioStationServiceAtom).play(station.id, profile.name);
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
