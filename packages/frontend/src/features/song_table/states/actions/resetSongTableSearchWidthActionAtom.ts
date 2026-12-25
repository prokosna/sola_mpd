import { atom } from "jotai";

import { songTableDeviceLayoutAtom } from "../atoms/songTableDeviceLayoutAtom";
import { setSongTableDeviceLayoutActionAtom } from "./setSongTableDeviceLayoutActionAtom";

export const resetSongTableSearchWidthActionAtom = atom(
	null,
	(get, set, searchName: string) => {
		const current = get(songTableDeviceLayoutAtom);
		if (current?.widthFlexByTagBySearchName?.[searchName] === undefined) {
			return;
		}
		const { [searchName]: _dropped, ...rest } =
			current.widthFlexByTagBySearchName;
		set(setSongTableDeviceLayoutActionAtom, {
			...current,
			widthFlexByTagBySearchName: rest,
		});
	},
);
