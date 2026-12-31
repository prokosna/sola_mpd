import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";

import { resolveWorkspaceSettings } from "./resolveWorkspaceSettings.js";

describe("resolveWorkspaceSettings", () => {
	it("fills missing sections with defaults", () => {
		const resolved = resolveWorkspaceSettings(create(WorkspaceSettingsSchema));

		expect(resolved.coverArt?.webSourcesEnabled).toBe(false);
		expect(resolved.advancedSearch?.endpoint).toBe("");
	});

	it("applies default advancedSearchEndpoint when advancedSearch is missing", () => {
		const resolved = resolveWorkspaceSettings(create(WorkspaceSettingsSchema), {
			advancedSearchEndpoint: "http://lainbow:8000",
		});

		expect(resolved.advancedSearch?.endpoint).toBe("http://lainbow:8000");
	});

	it("preserves stored empty advancedSearch endpoint even when default is set", () => {
		const stored = create(WorkspaceSettingsSchema, {
			advancedSearch: { endpoint: "" },
		});

		const resolved = resolveWorkspaceSettings(stored, {
			advancedSearchEndpoint: "http://lainbow:8000",
		});

		expect(resolved.advancedSearch?.endpoint).toBe("");
	});

	it("keeps stored values and does not share them with the input", () => {
		const stored = create(WorkspaceSettingsSchema, {
			coverArt: { webSourcesEnabled: true },
			advancedSearch: { endpoint: "http://localhost:8000" },
		});

		const resolved = resolveWorkspaceSettings(stored);

		expect(resolved).toEqual(stored);
		expect(resolved.coverArt).not.toBe(stored.coverArt);
		expect(resolved.advancedSearch).not.toBe(stored.advancedSearch);
	});
});
