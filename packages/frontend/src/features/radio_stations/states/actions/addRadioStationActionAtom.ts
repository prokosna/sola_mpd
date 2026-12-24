import { atom } from "jotai";

import type { RadioStationInput } from "../../services/RadioStationService";
import { changeRadioStationsActionAtom } from "./changeRadioStationsActionAtom";

export const addRadioStationActionAtom = atom(
	null,
	(_get, set, input: RadioStationInput) =>
		set(changeRadioStationsActionAtom, {
			failureTitle: "Could not add the radio station",
			change: (service) => service.add(input),
		}),
);
