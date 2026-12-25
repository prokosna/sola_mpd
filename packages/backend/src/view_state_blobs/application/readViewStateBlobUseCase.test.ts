import { describe, expect, it, vi } from "vitest";
import { readViewStateBlobUseCase } from "./readViewStateBlobUseCase.js";
import { createRepository } from "./testHelpers.js";

describe("readViewStateBlobUseCase", () => {
	it("returns the entry's data when found", () => {
		const repository = createRepository({
			get: vi.fn().mockReturnValue({
				data: "the-data",
				createdAt: 1,
				lastAccessedAt: 2,
			}),
		});

		expect(readViewStateBlobUseCase(repository, "some-token")).toBe("the-data");
		expect(repository.get).toHaveBeenCalledWith("some-token");
	});

	it("returns undefined when the token is unknown", () => {
		const repository = createRepository({
			get: vi.fn().mockReturnValue(undefined),
		});

		expect(
			readViewStateBlobUseCase(repository, "unknown-token"),
		).toBeUndefined();
	});
});
