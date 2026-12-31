import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";
import { advancedSearchSettingsAtom } from "./advancedSearchSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "./workspaceSettingsRepositoryAtom";

const configured = create(WorkspaceSettingsSchema, {
	advancedSearch: { endpoint: "http://localhost:8000" },
});

const setup = (repository: Partial<WorkspaceSettingsRepository>) => {
	const store = createStore();
	store.set(
		workspaceSettingsRepositoryAtom,
		repository as WorkspaceSettingsRepository,
	);
	return store;
};

describe("advancedSearchSettingsAtom", () => {
	it("is undefined until the settings are loaded", async () => {
		const store = setup({ get: async () => configured });
		const unsubscribe = store.sub(advancedSearchSettingsAtom, () => {});

		expect(store.get(advancedSearchSettingsAtom)).toBeUndefined();
		await vi.waitFor(() => {
			expect(store.get(advancedSearchSettingsAtom)).toEqual(
				configured.advancedSearch,
			);
		});
		unsubscribe();
	});
});
