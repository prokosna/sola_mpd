import { atom } from "jotai";

import type { RadioStationInput } from "../../services/RadioStationService";
import { changeRadioStationsActionAtom } from "./changeRadioStationsActionAtom";

export const updateRadioStationActionAtom = atom(
	null,
	(_get, set, { id, input }: { id: string; input: RadioStationInput }) =>
		set(changeRadioStationsActionAtom, {
			failureTitle: "Could not save the radio station",
			change: (service) => service.update(id, input),
		}),
);
