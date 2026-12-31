import { create } from "@bufbuild/protobuf";
import {
	WorkspaceSettingsRequest_UpdateAdvancedSearchSchema,
	WorkspaceSettingsRequest_UpdateCoverArtSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";

import { applyWorkspaceSettingsUpdate } from "./applyWorkspaceSettingsUpdate.js";

const updateCoverArt = (patch: { webSourcesEnabled?: boolean }) => ({
	case: "updateCoverArt" as const,
	value: create(WorkspaceSettingsRequest_UpdateCoverArtSchema, patch),
});

const updateAdvancedSearch = (patch: { endpoint?: string }) => ({
	case: "updateAdvancedSearch" as const,
	value: create(WorkspaceSettingsRequest_UpdateAdvancedSearchSchema, patch),
});

const settingsWith = (webSourcesEnabled: boolean) =>
	create(WorkspaceSettingsSchema, {
		coverArt: { webSourcesEnabled },
		advancedSearch: { endpoint: "http://localhost:8000" },
	});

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

	it("leaves unset cover art fields alone", () => {
		const result = applyWorkspaceSettingsUpdate(
			settingsWith(true),
			updateCoverArt({}),
		);

		expect(result.coverArt?.webSourcesEnabled).toBe(true);
	});

	it("validates, normalizes, and sets advancedSearch endpoint", () => {
		const settings = settingsWith(false);

		const result = applyWorkspaceSettingsUpdate(
			settings,
			updateAdvancedSearch({ endpoint: "  https://lainbow.example.com/// " }),
		);

		expect(result.advancedSearch?.endpoint).toBe("https://lainbow.example.com");
		expect(settings.advancedSearch?.endpoint).toBe("http://localhost:8000");
	});

	it("clears advancedSearch endpoint when given an empty string", () => {
		const result = applyWorkspaceSettingsUpdate(
			settingsWith(false),
			updateAdvancedSearch({ endpoint: "" }),
		);

		expect(result.advancedSearch?.endpoint).toBe("");
	});

	it("leaves unset advancedSearch fields alone", () => {
		const result = applyWorkspaceSettingsUpdate(
			settingsWith(false),
			updateAdvancedSearch({}),
		);

		expect(result.advancedSearch?.endpoint).toBe("http://localhost:8000");
	});

	it("throws when advancedSearch endpoint is invalid", () => {
		expect(() =>
			applyWorkspaceSettingsUpdate(
				settingsWith(false),
				updateAdvancedSearch({ endpoint: "file:///etc/passwd" }),
			),
		).toThrow("http or https");
	});

	it("leaves unset advancedSearch undefined when updating coverArt", () => {
		const stored = create(WorkspaceSettingsSchema);

		const result = applyWorkspaceSettingsUpdate(
			stored,
			updateCoverArt({ webSourcesEnabled: true }),
		);

		expect(result.coverArt?.webSourcesEnabled).toBe(true);
		expect(result.advancedSearch).toBeUndefined();
	});

	it("leaves unset coverArt undefined when updating advancedSearch", () => {
		const stored = create(WorkspaceSettingsSchema);

		const result = applyWorkspaceSettingsUpdate(
			stored,
			updateAdvancedSearch({ endpoint: "http://lainbow:8000" }),
		);

		expect(result.advancedSearch?.endpoint).toBe("http://lainbow:8000");
		expect(result.coverArt).toBeUndefined();
	});
});
