import { create } from "@bufbuild/protobuf";
import {
	WorkspaceSettingsRequest_UpdateCoverArtSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";

import { applyWorkspaceSettingsUpdate } from "./applyWorkspaceSettingsUpdate.js";

const updateCoverArt = (patch: { webSourcesEnabled?: boolean }) => ({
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
});
