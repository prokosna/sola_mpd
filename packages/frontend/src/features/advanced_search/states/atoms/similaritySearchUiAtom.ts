import { atom } from "jotai";
import { loadable } from "jotai/utils";

import { similaritySearchSongsAsyncAtom } from "./similaritySearchAtom";

const similaritySearchSongsLoadableAtom = loadable(
	similaritySearchSongsAsyncAtom,
);

export const isSimilaritySearchLoadingAtom = atom(
	(get) => get(similaritySearchSongsLoadableAtom).state === "loading",
);

export const isSimilaritySearchModalOpenAtom = atom<boolean>(false);
