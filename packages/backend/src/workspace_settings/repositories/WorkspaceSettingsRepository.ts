import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

export interface WorkspaceSettingsRepository {
	/** Always resolved: every section present, defaults applied. */
	get: () => WorkspaceSettings;
	save: (settings: WorkspaceSettings) => void;
}

/** All that other features receive. */
export type WorkspaceSettingsReader = Pick<WorkspaceSettingsRepository, "get">;
