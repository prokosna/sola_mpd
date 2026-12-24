import { atom } from "jotai";

import { workspaceSettingsAsyncAtom } from "../atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../atoms/workspaceSettingsRepositoryAtom";

// Assigns a fetched value: `set(xAsyncAtom, RESET)` is a no-op on an
// atomWithDefault that has never been written.
export const refreshWorkspaceSettingsActionAtom = atom(
	null,
	async (get, set) => {
		const settings = await get(workspaceSettingsRepositoryAtom).get();
		set(workspaceSettingsAsyncAtom, settings);
	},
);
