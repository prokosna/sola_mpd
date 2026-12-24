import { atom } from "jotai";

import { workspaceSettingsAtom } from "./workspaceSettingsAtom";

/** `undefined` until the settings are loaded. */
export const coverArtSettingsAtom = atom(
	(get) => get(workspaceSettingsAtom)?.coverArt,
);
