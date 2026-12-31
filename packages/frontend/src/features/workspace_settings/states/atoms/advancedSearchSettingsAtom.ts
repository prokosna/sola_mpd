import { atom } from "jotai";

import { workspaceSettingsAtom } from "./workspaceSettingsAtom";

/** `undefined` until the settings are loaded. */
export const advancedSearchSettingsAtom = atom(
	(get) => get(workspaceSettingsAtom)?.advancedSearch,
);
