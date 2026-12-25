import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { CoverArtSettingsPatch } from "../../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAsyncAtom } from "../atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../atoms/workspaceSettingsRepositoryAtom";

/** Resolves whether the change was saved. */
export const updateCoverArtSettingsActionAtom = atom(
	null,
	async (get, set, patch: CoverArtSettingsPatch) => {
		try {
			const settings = await get(
				workspaceSettingsRepositoryAtom,
			).updateCoverArt(patch);
			set(workspaceSettingsAsyncAtom, settings);
			return true;
		} catch (error) {
			console.error(error);
			showNotification({
				title: "Could not save the cover art settings",
				description: error instanceof Error ? error.message : String(error),
				status: "error",
			});
			return false;
		}
	},
);
