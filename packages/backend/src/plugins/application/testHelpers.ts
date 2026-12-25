import { vi } from "vitest";
import type { PluginClient } from "../services/PluginClient.js";

export const createPluginClient = (
	overrides?: Partial<PluginClient>,
): PluginClient => {
	return {
		register: vi.fn(),
		execute: vi.fn(),
		...overrides,
	};
};
