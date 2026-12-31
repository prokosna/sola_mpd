import { atom } from "jotai";
import { unwrap } from "jotai/utils";

import { similaritySearchSongsAsyncAtom } from "./similaritySearchAtom";

const similaritySearchSettledAtom = unwrap(
	atom((get) => {
		const value = get(similaritySearchSongsAsyncAtom);
		return value instanceof Promise
			? value.then(
					() => true,
					() => true,
				)
			: true;
	}),
	() => false,
);

export const isSimilaritySearchLoadingAtom = atom(
	(get) => !get(similaritySearchSettledAtom),
);

export const isSimilaritySearchModalOpenAtom = atom<boolean>(false);
