import { vi } from "vitest";
import type { ViewStateBlobRepository } from "../repositories/ViewStateBlobRepository.js";

export const createRepository = (
	overrides?: Partial<ViewStateBlobRepository>,
): ViewStateBlobRepository => {
	return {
		get: vi.fn(),
		put: vi.fn(),
		sweep: vi.fn(),
		...overrides,
	};
};
