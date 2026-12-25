import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAsyncAtom } from "../atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../atoms/workspaceSettingsRepositoryAtom";
import { updateCoverArtSettingsActionAtom } from "./updateCoverArtSettingsActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

const settingsWith = (webSourcesEnabled: boolean) =>
	create(WorkspaceSettingsSchema, { coverArt: { webSourcesEnabled } });
const off = settingsWith(false);
const on = settingsWith(true);

const setup = (repository: Partial<WorkspaceSettingsRepository>) => {
	const store = createStore();
	store.set(
		workspaceSettingsRepositoryAtom,
		repository as WorkspaceSettingsRepository,
	);
	return store;
};

describe("updateCoverArtSettingsActionAtom", () => {
	it("takes the settings the backend returned after an update", async () => {
		const updateCoverArt = vi.fn(async () => on);
		const store = setup({ get: async () => off, updateCoverArt });

		await expect(
			store.set(updateCoverArtSettingsActionAtom, {
				webSourcesEnabled: true,
			}),
		).resolves.toBe(true);

		expect(updateCoverArt).toHaveBeenCalledWith({ webSourcesEnabled: true });
		expect(store.get(workspaceSettingsAsyncAtom)).toEqual(on);
	});

	it("keeps the settings and notifies when an update fails", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const store = setup({
			get: async () => off,
			updateCoverArt: async () => {
				throw new Error("disk full");
			},
		});
		await store.get(workspaceSettingsAsyncAtom);

		await expect(
			store.set(updateCoverArtSettingsActionAtom, {
				webSourcesEnabled: true,
			}),
		).resolves.toBe(false);

		expect(await store.get(workspaceSettingsAsyncAtom)).toEqual(off);
		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({ description: "disk full" }),
		);
	});
});
