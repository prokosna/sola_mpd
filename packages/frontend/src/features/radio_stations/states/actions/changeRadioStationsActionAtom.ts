import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { RadioStationService } from "../../services/RadioStationService";
import { radioStationServiceAtom } from "../atoms/radioStationServiceAtom";
import { radioStationsAsyncAtom } from "../atoms/radioStationsAtom";

// Resolves to the error message when the change was not made.
export const changeRadioStationsActionAtom = atom(
	null,
	async (
		get,
		set,
		params: {
			failureTitle: string;
			change: (service: RadioStationService) => Promise<RadioStation[]>;
		},
	): Promise<string | undefined> => {
		try {
			const stations = await params.change(get(radioStationServiceAtom));
			set(radioStationsAsyncAtom, stations);
			return undefined;
		} catch (error) {
			console.error(error);
			const message = error instanceof Error ? error.message : String(error);
			showNotification({
				title: params.failureTitle,
				description: message,
				status: "error",
			});
			return message;
		}
	},
);
