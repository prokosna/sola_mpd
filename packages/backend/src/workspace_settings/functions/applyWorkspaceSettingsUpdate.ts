import { clone, create } from "@bufbuild/protobuf";
import { validateAndNormalizeAdvancedSearchEndpoint } from "@sola_mpd/shared/src/functions/advancedSearchEndpoint.js";
import {
	AdvancedSearchSettingsSchema,
	CoverArtSettingsSchema,
	type WorkspaceSettings,
	type WorkspaceSettingsRequest,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

export type WorkspaceSettingsUpdate = Exclude<
	WorkspaceSettingsRequest["command"],
	{ case: "get" } | { case: undefined }
>;

// No default case: an unhandled command fails type-checking on the return type.
export function applyWorkspaceSettingsUpdate(
	settings: WorkspaceSettings,
	command: WorkspaceSettingsUpdate,
): WorkspaceSettings {
	const next = clone(WorkspaceSettingsSchema, settings);
	switch (command.case) {
		case "updateCoverArt": {
			const { webSourcesEnabled } = command.value;
			next.coverArt ??= create(CoverArtSettingsSchema);
			if (webSourcesEnabled !== undefined) {
				next.coverArt.webSourcesEnabled = webSourcesEnabled;
			}
			return next;
		}
		case "updateAdvancedSearch": {
			const { endpoint } = command.value;
			next.advancedSearch ??= create(AdvancedSearchSettingsSchema);
			if (endpoint !== undefined) {
				const validation = validateAndNormalizeAdvancedSearchEndpoint(endpoint);
				if (!validation.ok) {
					throw new Error(validation.message);
				}
				next.advancedSearch.endpoint = validation.endpoint;
			}
			return next;
		}
	}
}
