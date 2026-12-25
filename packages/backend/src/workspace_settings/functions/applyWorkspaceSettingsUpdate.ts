import { clone, create } from "@bufbuild/protobuf";
import { findMusicBrainzContactError } from "@sola_mpd/shared/src/functions/musicBrainzContact.js";
import {
	CoverArtSettingsSchema,
	type WorkspaceSettings,
	type WorkspaceSettingsRequest,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";

export type WorkspaceSettingsUpdate = Exclude<
	WorkspaceSettingsRequest["command"],
	{ case: "get" } | { case: undefined }
>;

export function findWorkspaceSettingsUpdateError(
	command: WorkspaceSettingsUpdate,
): string | undefined {
	const { musicbrainzContact } = command.value;
	return musicbrainzContact === undefined
		? undefined
		: findMusicBrainzContactError(musicbrainzContact);
}

// No default case: an unhandled command fails type-checking on the return type.
export function applyWorkspaceSettingsUpdate(
	settings: WorkspaceSettings,
	command: WorkspaceSettingsUpdate,
): WorkspaceSettings {
	const next = clone(WorkspaceSettingsSchema, settings);
	switch (command.case) {
		case "updateCoverArt": {
			const { webSourcesEnabled, musicbrainzContact } = command.value;
			next.coverArt ??= create(CoverArtSettingsSchema);
			if (webSourcesEnabled !== undefined) {
				next.coverArt.webSourcesEnabled = webSourcesEnabled;
			}
			if (musicbrainzContact !== undefined) {
				next.coverArt.musicbrainzContact = musicbrainzContact.trim();
			}
			return next;
		}
	}
}
