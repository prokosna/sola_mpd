import { create } from "@bufbuild/protobuf";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it, vi } from "vitest";
import { getWorkspaceSettings } from "./getWorkspaceSettings.js";

describe("getWorkspaceSettings", () => {
	it("returns the resolved WorkspaceSettings from the reader", () => {
		const settings = create(WorkspaceSettingsSchema, {
			coverArt: { webSourcesEnabled: true },
		});
		const reader = { get: vi.fn(() => settings) };

		const result = getWorkspaceSettings(reader);

		expect(result).toBe(settings);
		expect(reader.get).toHaveBeenCalledOnce();
	});

	it("propagates errors thrown by the reader", () => {
		const reader = {
			get: vi.fn(() => {
				throw new Error("corrupt config");
			}),
		};

		expect(() => getWorkspaceSettings(reader)).toThrow("corrupt config");
	});
});
