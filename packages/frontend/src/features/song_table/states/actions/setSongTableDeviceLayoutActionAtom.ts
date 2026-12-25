import { atom } from "jotai";

import { deviceSettingsRepositoryAtom } from "../../../common";
import type { SongTableDeviceLayout } from "../../types/songTableTypes";
import {
	songTableDeviceLayoutAsyncAtom,
	songTableDeviceLayoutAtom,
	songTableLayoutKey,
} from "../atoms/songTableDeviceLayoutAtom";

export const setSongTableDeviceLayoutActionAtom = atom(
	null,
	(get, set, layout: SongTableDeviceLayout) => {
		// Migration still pending: refuse the write rather than commit a value
		// derived from a state that has not resolved yet.
		if (get(songTableDeviceLayoutAtom) === undefined) {
			return;
		}
		set(songTableDeviceLayoutAsyncAtom, layout);
		get(deviceSettingsRepositoryAtom).set(songTableLayoutKey, layout);
	},
);
