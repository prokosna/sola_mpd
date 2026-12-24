import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atomWithDefault } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { showNotification } from "../../../../lib/mantine/showNotification";
import { radioStationServiceAtom } from "./radioStationServiceAtom";

export const radioStationsAsyncAtom = atomWithDefault<
	Promise<RadioStation[]> | RadioStation[]
>(async (get) => get(radioStationServiceAtom).list());

export const radioStationsAtom = atomWithSync(
	radioStationsAsyncAtom,
	(error) => {
		console.error(error);
		showNotification({
			id: "radio-stations-load-error",
			title: "Could not load radio stations",
			description: error instanceof Error ? error.message : String(error),
			status: "error",
		});
	},
);
