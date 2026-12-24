import { atom } from "jotai";

import { changeRadioStationsActionAtom } from "./changeRadioStationsActionAtom";

export const moveRadioStationActionAtom = atom(
	null,
	(_get, set, { id, toIndex }: { id: string; toIndex: number }) =>
		set(changeRadioStationsActionAtom, {
			failureTitle: "Could not move the radio station",
			change: (service) => service.move(id, toIndex),
		}),
);
