import { create } from "@bufbuild/protobuf";
import {
	type WorkspaceSettings,
	WorkspaceSettingsRequest_UpdateCoverArtSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it, vi } from "vitest";
import { updateWorkspaceSettings } from "./updateWorkspaceSettings.js";

const command = {
	case: "updateCoverArt" as const,
	value: create(WorkspaceSettingsRequest_UpdateCoverArtSchema, {
		webSourcesEnabled: true,
	}),
};

const setup = () => {
	let value = create(WorkspaceSettingsSchema, {
		coverArt: { webSourcesEnabled: false },
	});
	const repository = {
		get: () => value,
		save: vi.fn((next: WorkspaceSettings) => {
			value = next;
		}),
	};
	const notifier = { changed: vi.fn() };
	return { repository, notifier };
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

	it("rejects an invalid contact without saving or notifying", () => {
		const { repository, notifier } = setup();

		expect(() =>
			updateWorkspaceSettings(repository, notifier, {
				case: "updateCoverArt",
				value: create(WorkspaceSettingsRequest_UpdateCoverArtSchema, {
					musicbrainzContact: "not a contact",
				}),
			}),
		).toThrow("e-mail address");
		expect(repository.save).not.toHaveBeenCalled();
		expect(notifier.changed).not.toHaveBeenCalled();
	});
});
