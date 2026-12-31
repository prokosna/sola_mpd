import { atom } from "jotai";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { AdvancedSearchSettingsPatch } from "../../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAsyncAtom } from "../atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../atoms/workspaceSettingsRepositoryAtom";

export const updateAdvancedSearchSettingsActionAtom = atom(
	null,
	async (get, set, patch: AdvancedSearchSettingsPatch) => {
		try {
			const settings = await get(
				workspaceSettingsRepositoryAtom,
			).updateAdvancedSearch(patch);
			set(workspaceSettingsAsyncAtom, settings);
		} catch (error) {
			console.error(error);
			showNotification({
				title: "Could not save the advanced search settings",
				description: error instanceof Error ? error.message : String(error),
				status: "error",
			});
		}
	},
);
