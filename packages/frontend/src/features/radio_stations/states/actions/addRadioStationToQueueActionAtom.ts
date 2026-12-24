import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { currentMpdProfileAtom } from "../../../profile";
import { radioStationServiceAtom } from "../atoms/radioStationServiceAtom";

export const addRadioStationToQueueActionAtom = atom(
	null,
	async (get, _set, station: RadioStation) => {
		try {
			const profile = get(currentMpdProfileAtom);
			if (profile === undefined) {
				throw new Error("No MPD profile is selected.");
			}
			const added = await get(radioStationServiceAtom).enqueue(
				station.id,
				profile.name,
			);
			showNotification({
				title: "Added station to queue",
				description: `"${added.name}" has been added to the play queue.`,
				status: "success",
			});
		} catch (error) {
			console.error(error);
			showNotification({
				title: "Could not add the station to the queue",
				description: error instanceof Error ? error.message : String(error),
				status: "error",
			});
		}
	},
);
