import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { atomWithDefault } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { LoadError } from "../../../error_notification/types/LoadError";
import { radioStationServiceAtom } from "./radioStationServiceAtom";

export const radioStationsAsyncAtom = atomWithDefault<
	Promise<RadioStation[]> | RadioStation[]
>(async (get) => get(radioStationServiceAtom).list());

export const radioStationsAtom = atomWithSync(radioStationsAsyncAtom, {
	toError: (cause) =>
		new LoadError({
			title: "Could not load radio stations",
			notificationId: "radio-stations-load-error",
			cause,
		}),
});
