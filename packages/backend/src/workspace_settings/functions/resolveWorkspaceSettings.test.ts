import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";

import { resolveWorkspaceSettings } from "./resolveWorkspaceSettings.js";

describe("resolveWorkspaceSettings", () => {
	it("fills a missing section", () => {
		const resolved = resolveWorkspaceSettings(create(WorkspaceSettingsSchema));

		expect(resolved.coverArt?.webSourcesEnabled).toBe(false);
	});

	it("keeps stored values and does not share them with the input", () => {
		const stored = create(WorkspaceSettingsSchema, {
			coverArt: { webSourcesEnabled: true },
		});

		const resolved = resolveWorkspaceSettings(stored);

		expect(resolved).toEqual(stored);
		expect(resolved.coverArt).not.toBe(stored.coverArt);
	});
});
