import { describe, expect, it, vi } from "vitest";
import {
	sweepViewStateBlobsUseCase,
	VIEW_STATE_BLOB_MAX_AGE_MS,
} from "./sweepViewStateBlobsUseCase.js";
import { createRepository } from "./testHelpers.js";

describe("sweepViewStateBlobsUseCase", () => {
	it("defaults to the 90-day retention window", () => {
		const repository = createRepository({
			sweep: vi.fn().mockReturnValue(3),
		});

		const removedCount = sweepViewStateBlobsUseCase(repository);

		expect(repository.sweep).toHaveBeenCalledWith(VIEW_STATE_BLOB_MAX_AGE_MS);
		expect(removedCount).toBe(3);
	});

	it("accepts an explicit maxAgeMs override", () => {
		const repository = createRepository({ sweep: vi.fn().mockReturnValue(0) });

		sweepViewStateBlobsUseCase(repository, 1_000);

		expect(repository.sweep).toHaveBeenCalledWith(1_000);
	});
});
