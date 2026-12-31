import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { createElement, type PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";

import { workspaceSettingsRepositoryAtom } from "../states/atoms/workspaceSettingsRepositoryAtom";
import { useAdvancedSearchSettingsEditor } from "./useAdvancedSearchSettingsEditor";

const settingsWith = (endpoint: string) =>
	create(WorkspaceSettingsSchema, { advancedSearch: { endpoint } });

function setup(initialEndpoint = "") {
	const updateAdvancedSearch = vi.fn(async (patch: { endpoint?: string }) =>
		settingsWith(patch.endpoint ?? ""),
	);
	const store = createStore();
	store.set(workspaceSettingsRepositoryAtom, {
		get: async () => settingsWith(initialEndpoint),
		updateCoverArt: vi.fn(),
		updateAdvancedSearch,
	});
	const view = renderHook(() => useAdvancedSearchSettingsEditor(), {
		wrapper: ({ children }: PropsWithChildren) =>
			createElement(Provider, { store }, children),
	});
	return { ...view, updateAdvancedSearch };
}

describe("useAdvancedSearchSettingsEditor", () => {
	it("is disabled until loaded, validates input, and normalizes on save", async () => {
		const view = setup();
		expect(view.result.current.isDisabled).toBe(true);
		await waitFor(() => expect(view.result.current.isDisabled).toBe(false));
		expect(view.result.current.endpoint).toBe("");
		expect(view.result.current.canSave).toBe(false);
		expect(view.result.current.canClear).toBe(false);

		act(() => view.result.current.onEndpointChange("ftp://invalid"));
		expect(view.result.current.errorMessage).toContain("http or https");
		expect(view.result.current.canSave).toBe(false);

		act(() => view.result.current.onEndpointChange("http://localhost:8000/"));
		expect(view.result.current.errorMessage).toBeUndefined();
		expect(view.result.current.canSave).toBe(true);

		await act(async () => view.result.current.onSubmit());

		expect(view.updateAdvancedSearch).toHaveBeenCalledExactlyOnceWith({
			endpoint: "http://localhost:8000",
		});
		await waitFor(() => {
			expect(view.result.current.endpoint).toBe("http://localhost:8000");
			expect(view.result.current.canSave).toBe(false);
			expect(view.result.current.canClear).toBe(true);
		});
	});

	it("clears a configured endpoint", async () => {
		const view = setup("http://localhost:8000");
		await waitFor(() => expect(view.result.current.isDisabled).toBe(false));
		expect(view.result.current.endpoint).toBe("http://localhost:8000");
		expect(view.result.current.canClear).toBe(true);

		await act(async () => view.result.current.onClear());

		expect(view.updateAdvancedSearch).toHaveBeenCalledExactlyOnceWith({
			endpoint: "",
		});
		await waitFor(() => {
			expect(view.result.current.endpoint).toBe("");
			expect(view.result.current.canClear).toBe(false);
		});
	});
});
