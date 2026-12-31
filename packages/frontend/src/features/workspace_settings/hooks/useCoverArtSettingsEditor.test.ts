import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { createElement, type PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";

import { workspaceSettingsRepositoryAtom } from "../states/atoms/workspaceSettingsRepositoryAtom";
import { useCoverArtSettingsEditor } from "./useCoverArtSettingsEditor";

const settingsWith = (webSourcesEnabled: boolean) =>
	create(WorkspaceSettingsSchema, { coverArt: { webSourcesEnabled } });

function setup() {
	const updateCoverArt = vi.fn(async () => settingsWith(true));
	const store = createStore();
	store.set(workspaceSettingsRepositoryAtom, {
		get: async () => settingsWith(false),
		updateCoverArt,
		updateAdvancedSearch: vi.fn(),
	});
	const view = renderHook(() => useCoverArtSettingsEditor(), {
		wrapper: ({ children }: PropsWithChildren) =>
			createElement(Provider, { store }, children),
	});
	return { ...view, updateCoverArt };
}

describe("useCoverArtSettingsEditor", () => {
	it("is disabled until loaded, then saves what the switch says", async () => {
		const view = setup();
		expect(view.result.current.isDisabled).toBe(true);
		await waitFor(() => expect(view.result.current.isDisabled).toBe(false));
		expect(view.result.current.isEnabled).toBe(false);

		await act(async () => view.result.current.onEnabledChange(true));

		expect(view.updateCoverArt).toHaveBeenCalledExactlyOnceWith({
			webSourcesEnabled: true,
		});
		await waitFor(() => expect(view.result.current.isEnabled).toBe(true));
	});
});
