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

	it.each([
		["  me@example.org ", "me@example.org"],
		["me@example.org\r\n", "me@example.org"],
		["   ", ""],
		["not a contact", ""],
		["me@example.org\r\nX-Header: 1", ""],
	])("resolves the stored contact %j to %j", (stored, resolved) => {
		const settings = resolveWorkspaceSettings(
			create(WorkspaceSettingsSchema, {
				coverArt: { musicbrainzContact: stored },
			}),
		);

		expect(settings.coverArt?.musicbrainzContact).toBe(resolved);
	});
});
