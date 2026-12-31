import { create } from "@bufbuild/protobuf";
import {
	type WorkspaceSettings,
	WorkspaceSettingsRequest_UpdateCoverArtSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it, vi } from "vitest";
import {
	resolveWorkspaceSettings,
	type WorkspaceSettingsDefaults,
} from "../functions/resolveWorkspaceSettings.js";
import { updateWorkspaceSettings } from "./updateWorkspaceSettings.js";

const command = {
	case: "updateCoverArt" as const,
	value: create(WorkspaceSettingsRequest_UpdateCoverArtSchema, {
		webSourcesEnabled: true,
	}),
};

const setup = (defaults?: WorkspaceSettingsDefaults) => {
	let value = create(WorkspaceSettingsSchema);
	let currentDefaults = defaults;
	const repository = {
		get: () => resolveWorkspaceSettings(value, currentDefaults),
		getStored: () => value,
		save: vi.fn((next: WorkspaceSettings) => {
			value = next;
		}),
	};
	const notifier = { changed: vi.fn() };
	return {
		repository,
		notifier,
		stored: () => value,
		setDefaults: (next: WorkspaceSettingsDefaults) => {
			currentDefaults = next;
		},
	};
};

describe("updateWorkspaceSettings", () => {
	it("saves the update, then notifies", () => {
		const { repository, notifier } = setup();

		const settings = updateWorkspaceSettings(repository, notifier, command);

		expect(settings.coverArt?.webSourcesEnabled).toBe(true);
		expect(repository.save).toHaveBeenCalledOnce();
		expect(notifier.changed).toHaveBeenCalledOnce();
		expect(repository.save.mock.invocationCallOrder[0]).toBeLessThan(
			notifier.changed.mock.invocationCallOrder[0],
		);
	});

	it("preserves unset advancedSearch in stored document so environment defaults still apply", () => {
		const { repository, notifier, stored, setDefaults } = setup({
			advancedSearchEndpoint: "http://lainbow:8000",
		});

		const settings = updateWorkspaceSettings(repository, notifier, command);

		expect(settings.coverArt?.webSourcesEnabled).toBe(true);
		expect(settings.advancedSearch?.endpoint).toBe("http://lainbow:8000");
		expect(stored().advancedSearch).toBeUndefined();

		setDefaults({ advancedSearchEndpoint: "http://lainbow-updated:9000" });
		expect(repository.get().advancedSearch?.endpoint).toBe(
			"http://lainbow-updated:9000",
		);
	});

	it("does not notify when the save fails", () => {
		const { repository, notifier } = setup();
		repository.save.mockImplementationOnce(() => {
			throw new Error("disk full");
		});

		expect(() =>
			updateWorkspaceSettings(repository, notifier, command),
		).toThrow("disk full");
		expect(notifier.changed).not.toHaveBeenCalled();
	});
});
