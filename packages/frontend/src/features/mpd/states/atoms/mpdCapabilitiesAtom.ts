import { atom } from "jotai";

import { statsAtom } from "../../../stats/states/atoms/statsAtom";
import { isMpd024OrLater } from "../../functions/mpdVersion";

export type MpdCapabilities = {
	isMpd024OrLater: boolean;
};

export const mpdCapabilitiesAtom = atom<MpdCapabilities | undefined>((get) => {
	const stats = get(statsAtom);
	if (stats === undefined) {
		return undefined;
	}
	return {
		isMpd024OrLater: isMpd024OrLater(stats.version),
	};
});
