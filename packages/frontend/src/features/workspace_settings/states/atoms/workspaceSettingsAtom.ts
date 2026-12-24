import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { atomWithDefault } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { showNotification } from "../../../../lib/mantine/showNotification";
import { workspaceSettingsRepositoryAtom } from "./workspaceSettingsRepositoryAtom";

export const workspaceSettingsAsyncAtom = atomWithDefault<
	Promise<WorkspaceSettings> | WorkspaceSettings
>(async (get) => get(workspaceSettingsRepositoryAtom).get());

export const workspaceSettingsAtom = atomWithSync(
	workspaceSettingsAsyncAtom,
	(error) => {
		console.error(error);
		showNotification({
			id: "workspace-settings-load-error",
			title: "Could not load the shared settings",
			description: error instanceof Error ? error.message : String(error),
			status: "error",
		});
	},
);
