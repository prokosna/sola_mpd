import { clone, create } from "@bufbuild/protobuf";
import { findMusicBrainzContactError } from "@sola_mpd/shared/src/functions/musicBrainzContact.js";
import {
	CoverArtSettingsSchema,
	type WorkspaceSettings,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

/**
 * The only place that fills missing sections and defaults. Returns a copy, so
 * a reader cannot change the stored document through it.
 */
export function resolveWorkspaceSettings(
	stored: WorkspaceSettings,
): WorkspaceSettings {
	const settings = clone(WorkspaceSettingsSchema, stored);
	settings.coverArt ??= create(CoverArtSettingsSchema);
	// The stored file can be edited by hand.
	const contact = settings.coverArt.musicbrainzContact.trim();
	settings.coverArt.musicbrainzContact =
		findMusicBrainzContactError(contact) === undefined ? contact : "";
	return settings;
}
