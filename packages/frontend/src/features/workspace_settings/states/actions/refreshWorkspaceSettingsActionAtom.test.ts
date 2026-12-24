import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it, vi } from "vitest";

import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAsyncAtom } from "../atoms/workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "../atoms/workspaceSettingsRepositoryAtom";
import { refreshWorkspaceSettingsActionAtom } from "./refreshWorkspaceSettingsActionAtom";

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

describe("refreshWorkspaceSettingsActionAtom", () => {
	it("refetches for a client that has never written the settings", async () => {
		const get = vi
			.fn<WorkspaceSettingsRepository["get"]>()
			.mockResolvedValueOnce(off)
			.mockResolvedValueOnce(on);
		const store = setup({ get });
		await store.get(workspaceSettingsAsyncAtom);

		await store.set(refreshWorkspaceSettingsActionAtom);

		expect(await store.get(workspaceSettingsAsyncAtom)).toEqual(on);
	});
});
