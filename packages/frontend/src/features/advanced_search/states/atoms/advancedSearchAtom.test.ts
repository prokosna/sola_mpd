import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { createStore } from "jotai";
import { describe, expect, it } from "vitest";

import { workspaceSettingsAsyncAtom } from "../../../workspace_settings/states/atoms/workspaceSettingsAtom";
import { advancedSearchEndpointAtom } from "./advancedSearchAtom";

describe("advancedSearchEndpointAtom", () => {
	it.each([
		[undefined, undefined],
		["", undefined],
		["http://localhost:8000", "http://localhost:8000"],
	])("derives %j -> %j from workspaceSettings", (stored, expected) => {
		const store = createStore();
		store.set(
			workspaceSettingsAsyncAtom,
			create(WorkspaceSettingsSchema, {
				advancedSearch: stored === undefined ? undefined : { endpoint: stored },
			}),
		);

		expect(store.get(advancedSearchEndpointAtom)).toBe(expected);
	});
});
