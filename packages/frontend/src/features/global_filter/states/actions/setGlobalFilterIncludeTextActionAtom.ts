import { atom } from "jotai";

import { globalFilterIncludeTextAtom } from "../atoms/globalFilterAtom";

export const setGlobalFilterIncludeTextActionAtom = atom(
	null,
	(_get, set, text: string) => {
		set(globalFilterIncludeTextAtom, text);
	},
);
