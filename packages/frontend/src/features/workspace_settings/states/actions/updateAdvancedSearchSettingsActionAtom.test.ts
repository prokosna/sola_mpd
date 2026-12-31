import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAsyncAtom } from "../atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../atoms/workspaceSettingsRepositoryAtom";
import { updateAdvancedSearchSettingsActionAtom } from "./updateAdvancedSearchSettingsActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const settingsWith = (endpoint: string) =>
	create(WorkspaceSettingsSchema, { advancedSearch: { endpoint } });
const empty = settingsWith("");
const configured = settingsWith("http://localhost:8000");

const setup = (repository: Partial<WorkspaceSettingsRepository>) => {
	const store = createStore();
	store.set(
		workspaceSettingsRepositoryAtom,
		repository as WorkspaceSettingsRepository,
	);
	return store;
};

describe("updateAdvancedSearchSettingsActionAtom", () => {
	it("takes the settings the backend returned after an update", async () => {
		const updateAdvancedSearch = vi.fn(async () => configured);
		const store = setup({ get: async () => empty, updateAdvancedSearch });

		await store.set(updateAdvancedSearchSettingsActionAtom, {
			endpoint: "http://localhost:8000",
		});

		expect(updateAdvancedSearch).toHaveBeenCalledWith({
			endpoint: "http://localhost:8000",
		});
		expect(store.get(workspaceSettingsAsyncAtom)).toEqual(configured);
	});

	it("keeps the settings and notifies when an update fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const store = setup({
			get: async () => empty,
			updateAdvancedSearch: async () => {
				throw new Error("invalid url");
			},
		});
		await store.get(workspaceSettingsAsyncAtom);

		await store.set(updateAdvancedSearchSettingsActionAtom, {
			endpoint: "ftp://bad",
		});

		expect(await store.get(workspaceSettingsAsyncAtom)).toEqual(empty);
		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({ description: "invalid url" }),
		);
	});
});
