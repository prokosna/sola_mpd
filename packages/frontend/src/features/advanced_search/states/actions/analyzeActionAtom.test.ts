import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../../lib/mantine/showNotification";
import { workspaceSettingsAsyncAtom } from "../../../workspace_settings/states/atoms/workspaceSettingsAtom";
import type { AdvancedSearchClient } from "../../services/AdvancedSearchClient";
import { advancedSearchClientAtom } from "../atoms/advancedSearchClientAtom";
import { analyzeActionAtom } from "./analyzeActionAtom";

vi.mock("../../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

describe("analyzeActionAtom", () => {
	const command = vi.fn();

	function setup(endpoint?: string) {
		const store = createStore();
		store.set(advancedSearchClientAtom, {
			command,
		} as unknown as AdvancedSearchClient);
		store.set(
			workspaceSettingsAsyncAtom,
			create(WorkspaceSettingsSchema, {
				advancedSearch: { endpoint: endpoint ?? "" },
			}),
		);
		return store;
	}

	beforeEach(() => {
		command.mockReset();
		vi.mocked(showNotification).mockClear();
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	it("notifies success once the request is accepted", async () => {
		command.mockResolvedValue({});
		const store = setup("http://localhost:1234");

		await store.set(analyzeActionAtom);

		expect(command).toHaveBeenCalledOnce();
		expect(showNotification).toHaveBeenCalledWith({
			title: "Retrying failed analysis",
			status: "success",
		});
	});

	it("notifies an error when the request fails", async () => {
		command.mockRejectedValue(new Error("boom"));
		const store = setup("http://localhost:1234");

		await store.set(analyzeActionAtom);

		expect(showNotification).toHaveBeenCalledWith({
			title: "Could not retry failed analysis",
			description: "boom",
			status: "error",
		});
	});

	it("does nothing without an endpoint", async () => {
		const store = setup(undefined);

		await store.set(analyzeActionAtom);

		expect(command).not.toHaveBeenCalled();
		expect(showNotification).not.toHaveBeenCalled();
	});
});
