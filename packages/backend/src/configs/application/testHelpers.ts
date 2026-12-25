import type { BrowserState } from "@sola_mpd/shared/src/models/browser_pb.js";
import { vi } from "vitest";
import type { ConfigRepository } from "../repositories/ConfigRepository.js";

export const createConfigRepository = (
	overrides?: Partial<ConfigRepository<BrowserState>>,
): ConfigRepository<BrowserState> => {
	return {
		get: vi.fn(),
		update: vi.fn(),
		...overrides,
	};
};
