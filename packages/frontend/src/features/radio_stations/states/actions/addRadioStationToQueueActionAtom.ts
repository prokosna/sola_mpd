import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { mpdClientAtom } from "../../../mpd";
import { currentMpdProfileAtom } from "../../../profile";
import { addRadioStationToQueue } from "../../functions/radioStationCommand";

export const addRadioStationToQueueActionAtom = atom(
	null,
	async (get, _set, station: RadioStation) => {
		const mpdClient = get(mpdClientAtom);
		const profile = get(currentMpdProfileAtom);
		if (mpdClient === undefined || profile === undefined) {
			return;
		}
		try {
			await addRadioStationToQueue(mpdClient, profile, station);
			showNotification({
				title: "Added station to queue",
				description: `"${station.name}" has been added to the play queue.`,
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
