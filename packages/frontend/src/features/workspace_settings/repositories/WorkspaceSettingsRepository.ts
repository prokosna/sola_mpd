import type { WorkspaceSettings } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

/** Only the fields that are set are changed. */
export type CoverArtSettingsPatch = {
	webSourcesEnabled?: boolean;
};

/** Only the fields that are set are changed. */
export type AdvancedSearchSettingsPatch = {
	endpoint?: string;
};

// All methods resolve to the settings on the server and reject with its error message.
export interface WorkspaceSettingsRepository {
	get: () => Promise<WorkspaceSettings>;
	updateCoverArt: (patch: CoverArtSettingsPatch) => Promise<WorkspaceSettings>;
	updateAdvancedSearch: (
		patch: AdvancedSearchSettingsPatch,
	) => Promise<WorkspaceSettings>;
}
