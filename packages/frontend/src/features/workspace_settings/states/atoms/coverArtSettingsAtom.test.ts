import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";
import { coverArtSettingsAtom } from "./coverArtSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "./workspaceSettingsRepositoryAtom";

const on = create(WorkspaceSettingsSchema, {
	coverArt: { webSourcesEnabled: true },
});

const setup = (repository: Partial<WorkspaceSettingsRepository>) => {
	const store = createStore();
	store.set(
		workspaceSettingsRepositoryAtom,
		repository as WorkspaceSettingsRepository,
	);
	return store;
};

describe("coverArtSettingsAtom", () => {
	it("is undefined until the settings are loaded", async () => {
		const store = setup({ get: async () => on });
		const unsubscribe = store.sub(coverArtSettingsAtom, () => {});

		expect(store.get(coverArtSettingsAtom)).toBeUndefined();
		await vi.waitFor(() => {
			expect(store.get(coverArtSettingsAtom)).toEqual(on.coverArt);
		});
		unsubscribe();
	});
});
