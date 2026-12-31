import { clone, create } from "@bufbuild/protobuf";
import {
	AdvancedSearchSettingsSchema,
	CoverArtSettingsSchema,
	type WorkspaceSettings,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

export type WorkspaceSettingsDefaults = {
	advancedSearchEndpoint?: string;
};

/**
 * The only place that fills missing sections and defaults. Returns a copy, so
 * a reader cannot change the stored document through it.
 */
export function resolveWorkspaceSettings(
	stored: WorkspaceSettings,
	defaults?: WorkspaceSettingsDefaults,
): WorkspaceSettings {
	const settings = clone(WorkspaceSettingsSchema, stored);
	settings.coverArt ??= create(CoverArtSettingsSchema);
	settings.advancedSearch ??= create(AdvancedSearchSettingsSchema, {
		endpoint: defaults?.advancedSearchEndpoint ?? "",
	});
	return settings;
}
