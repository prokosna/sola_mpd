import { atom } from "jotai";

import { changeRadioStationsActionAtom } from "./changeRadioStationsActionAtom";

export const removeRadioStationActionAtom = atom(
	null,
	(_get, set, id: string) =>
		set(changeRadioStationsActionAtom, {
			failureTitle: "Could not delete the radio station",
			change: (service) => service.remove(id),
		}),
);
