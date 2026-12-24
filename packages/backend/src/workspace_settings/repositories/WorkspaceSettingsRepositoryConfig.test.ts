import { create } from "@bufbuild/protobuf";
import {
	type WorkspaceSettings,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";

import { WorkspaceSettingsRepositoryConfig } from "./WorkspaceSettingsRepositoryConfig.js";

const setup = () => {
	let stored = create(WorkspaceSettingsSchema);
	const repository = new WorkspaceSettingsRepositoryConfig({
		get: () => stored,
		update: (value: WorkspaceSettings) => {
			stored = value;
		},
	});
	return { repository, stored: () => stored };
};

describe("WorkspaceSettingsRepositoryConfig", () => {
	it("returns resolved settings without storing anything", () => {
		const { repository, stored } = setup();

		expect(repository.get().coverArt?.webSourcesEnabled).toBe(false);
		expect(stored().coverArt).toBeUndefined();
	});

	it("changes the stored document only through save", () => {
		const { repository } = setup();
		const settings = repository.get();
		if (settings.coverArt === undefined) {
			throw new Error("Not resolved");
		}
		settings.coverArt.webSourcesEnabled = true;
		expect(repository.get().coverArt?.webSourcesEnabled).toBe(false);

		repository.save(settings);
		settings.coverArt.webSourcesEnabled = false;

		expect(repository.get().coverArt?.webSourcesEnabled).toBe(true);
	});
});
