import { createStore } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { WorkspaceSettingsRepository } from "../../repositories/WorkspaceSettingsRepository";
import { workspaceSettingsAtom } from "./workspaceSettingsAtom";
import { workspaceSettingsRepositoryAtom } from "./workspaceSettingsRepositoryAtom";

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const raised: unknown[] = [];

beforeEach(() => {
	raised.length = 0;
	// Intercepted: a real unhandled rejection fails the test run.
	vi.spyOn(Promise, "reject").mockImplementation((reason) => {
		raised.push(reason);
		return new Promise<never>(() => {});
	});
	vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("workspaceSettingsAtom", () => {
	it("raises a failed load for its notification", async () => {
		const store = createStore();
		store.set(workspaceSettingsRepositoryAtom, {
			get: async () => {
				throw new Error("offline");
			},
		} as Partial<WorkspaceSettingsRepository> as WorkspaceSettingsRepository);
		store.sub(workspaceSettingsAtom, () => {});

		await flush();

		expect(store.get(workspaceSettingsAtom)).toBeUndefined();
		expect(raised).toEqual([
			expect.objectContaining({
				name: "LoadError",
				title: "Could not load the shared settings",
				notificationId: "workspace-settings-load-error",
				message: "offline",
			}),
		]);
	});
});
