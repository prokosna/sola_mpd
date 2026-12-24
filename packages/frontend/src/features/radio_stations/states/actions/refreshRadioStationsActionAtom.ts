import { atom } from "jotai";

import { radioStationServiceAtom } from "../atoms/radioStationServiceAtom";
import { radioStationsAsyncAtom } from "../atoms/radioStationsAtom";

// Assigns a freshly fetched value: `set(xAsyncAtom, RESET)` is a no-op on an
// atomWithDefault the client has never locally written, so the refetch a
// peer's broadcast asks for would silently not happen.
export const refreshRadioStationsActionAtom = atom(null, async (get, set) => {
	const service = get(radioStationServiceAtom);
	const stations = await service.list();
	set(radioStationsAsyncAtom, stations);
});
