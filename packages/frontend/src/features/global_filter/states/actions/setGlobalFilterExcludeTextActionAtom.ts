import { atom } from "jotai";

import { globalFilterExcludeTextAtom } from "../atoms/globalFilterAtom";

export const setGlobalFilterExcludeTextActionAtom = atom(
	null,
	(_get, set, text: string) => {
		set(globalFilterExcludeTextAtom, text);
	},
);
