import { atom } from "jotai";

import { convertGlobalFilterTextToTerms } from "../../functions/globalFilterTerms";
import type { GlobalFilter } from "../../types/globalFilter";

export const globalFilterIncludeTextAtom = atom("");

export const globalFilterExcludeTextAtom = atom("");

export const globalFilterIncludeTermsAtom = atom((get) =>
	convertGlobalFilterTextToTerms(get(globalFilterIncludeTextAtom)),
);

export const globalFilterExcludeTermsAtom = atom((get) =>
	convertGlobalFilterTextToTerms(get(globalFilterExcludeTextAtom)),
);

export const globalFilterAtom = atom<GlobalFilter>((get) => ({
	includeTerms: get(globalFilterIncludeTermsAtom),
	excludeTerms: get(globalFilterExcludeTermsAtom),
}));

export const isGlobalFilterActiveAtom = atom((get) => {
	const { includeTerms, excludeTerms } = get(globalFilterAtom);
	return includeTerms.length > 0 || excludeTerms.length > 0;
});
