import { atom } from "jotai";

import { browserFilterValuesMapAsyncAtom } from "../atoms/browserFiltersAtom";
import { browserSongsAsyncAtom } from "../atoms/browserSongsAtom";

export const refreshBrowserLibraryActionAtom = atom(null, (_get, set) => {
	set(browserFilterValuesMapAsyncAtom);
	set(browserSongsAsyncAtom);
});
