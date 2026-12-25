import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { atomWithDefault } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import { LoadError } from "../../../error_notification/types/LoadError";
import { workspaceSettingsRepositoryAtom } from "./workspaceSettingsRepositoryAtom";

export const workspaceSettingsAsyncAtom = atomWithDefault<
	Promise<WorkspaceSettings> | WorkspaceSettings
>(async (get) => get(workspaceSettingsRepositoryAtom).get());

export const workspaceSettingsAtom = atomWithSync(workspaceSettingsAsyncAtom, {
	toError: (cause) =>
		new LoadError({
			title: "Could not load the shared settings",
			notificationId: "workspace-settings-load-error",
			cause,
		}),
});
