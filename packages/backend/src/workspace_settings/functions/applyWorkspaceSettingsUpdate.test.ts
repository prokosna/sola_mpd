import { create } from "@bufbuild/protobuf";
import {
	WorkspaceSettingsRequest_UpdateCoverArtSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";

import { applyWorkspaceSettingsUpdate } from "./applyWorkspaceSettingsUpdate.js";

const updateCoverArt = (patch: {
	webSourcesEnabled?: boolean;
	musicbrainzContact?: string;
}) => ({
	case: "updateCoverArt" as const,
	value: create(WorkspaceSettingsRequest_UpdateCoverArtSchema, patch),
});

const settingsWith = (webSourcesEnabled: boolean) =>
	create(WorkspaceSettingsSchema, { coverArt: { webSourcesEnabled } });

describe("applyWorkspaceSettingsUpdate", () => {
	it.each([true, false])("sets webSourcesEnabled to %s", (next) => {
		const settings = settingsWith(!next);

		const result = applyWorkspaceSettingsUpdate(
			settings,
			updateCoverArt({ webSourcesEnabled: next }),
		);

		expect(result.coverArt?.webSourcesEnabled).toBe(next);
		expect(settings.coverArt?.webSourcesEnabled).toBe(!next);
	});

	it("leaves unset fields alone", () => {
		const result = applyWorkspaceSettingsUpdate(
			settingsWith(true),
			updateCoverArt({}),
		);

		expect(result.coverArt?.webSourcesEnabled).toBe(true);
	});

	it("stores the contact trimmed, and can clear it", () => {
		const set = applyWorkspaceSettingsUpdate(
			settingsWith(true),
			updateCoverArt({ musicbrainzContact: "  me@example.org " }),
		);
		expect(set.coverArt?.musicbrainzContact).toBe("me@example.org");
		expect(set.coverArt?.webSourcesEnabled).toBe(true);

		const cleared = applyWorkspaceSettingsUpdate(
			set,
			updateCoverArt({ musicbrainzContact: "" }),
		);
		expect(cleared.coverArt?.musicbrainzContact).toBe("");
	});
});
