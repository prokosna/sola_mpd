import { create } from "@bufbuild/protobuf";
import {
	type WorkspaceSettings,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it } from "vitest";
import type { WorkspaceSettingsDefaults } from "../functions/resolveWorkspaceSettings.js";
import { WorkspaceSettingsRepositoryConfig } from "./WorkspaceSettingsRepositoryConfig.js";

const setup = (defaults?: WorkspaceSettingsDefaults) => {
	let stored = create(WorkspaceSettingsSchema);
	const repository = new WorkspaceSettingsRepositoryConfig(
		{
			get: () => stored,
			update: (value: WorkspaceSettings) => {
				stored = value;
			},
		},
		defaults,
	);
	return { repository, stored: () => stored };
};

describe("WorkspaceSettingsRepositoryConfig", () => {
	it("returns resolved settings without storing anything", () => {
		const { repository, stored } = setup({
			advancedSearchEndpoint: "http://lainbow:8000",
		});

		const settings = repository.get();
		expect(settings.coverArt?.webSourcesEnabled).toBe(false);
		expect(settings.advancedSearch?.endpoint).toBe("http://lainbow:8000");
		expect(stored().coverArt).toBeUndefined();
		expect(stored().advancedSearch).toBeUndefined();
	});

	it("changes the stored document only through save", () => {
		const { repository } = setup();
		const settings = repository.get();
		if (
			settings.coverArt === undefined ||
			settings.advancedSearch === undefined
		) {
			throw new Error("Not resolved");
		}
		settings.coverArt.webSourcesEnabled = true;
		settings.advancedSearch.endpoint = "http://localhost:8000";
		expect(repository.get().coverArt?.webSourcesEnabled).toBe(false);
		expect(repository.get().advancedSearch?.endpoint).toBe("");

		repository.save(settings);
		settings.coverArt.webSourcesEnabled = false;
		settings.advancedSearch.endpoint = "";

		expect(repository.get().coverArt?.webSourcesEnabled).toBe(true);
		expect(repository.get().advancedSearch?.endpoint).toBe(
			"http://localhost:8000",
		);
	});

	it("returns a clone of the un-defaulted stored document from getStored", () => {
		const { repository, stored } = setup({
			advancedSearchEndpoint: "http://lainbow:8000",
		});

		const raw = repository.getStored();
		expect(raw.coverArt).toBeUndefined();
		expect(raw.advancedSearch).toBeUndefined();

		raw.schemaVersion = 999;
		expect(stored().schemaVersion).toBe(0);
	});

	it("keeps advancedSearch undefined in stored document when only coverArt is saved", () => {
		let stored = create(WorkspaceSettingsSchema);
		const configRepo = {
			get: () => stored,
			update: (value: WorkspaceSettings) => {
				stored = value;
			},
		};
		const repoV1 = new WorkspaceSettingsRepositoryConfig(configRepo, {
			advancedSearchEndpoint: "http://lainbow:8000",
		});

		const next = repoV1.getStored();
		next.coverArt = create(WorkspaceSettingsSchema, {
			coverArt: { webSourcesEnabled: true },
		}).coverArt;
		repoV1.save(next);

		expect(stored.advancedSearch).toBeUndefined();
		expect(repoV1.getStored().advancedSearch).toBeUndefined();
		expect(repoV1.get().advancedSearch?.endpoint).toBe("http://lainbow:8000");

		const repoV2 = new WorkspaceSettingsRepositoryConfig(configRepo, {
			advancedSearchEndpoint: "http://lainbow-v2:9000",
		});
		expect(repoV2.get().advancedSearch?.endpoint).toBe(
			"http://lainbow-v2:9000",
		);
	});
});
