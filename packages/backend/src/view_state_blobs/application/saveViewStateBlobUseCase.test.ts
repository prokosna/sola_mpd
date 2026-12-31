import { describe, expect, it } from "vitest";
import { MAX_VIEW_STATE_BLOB_BYTES } from "../const/viewStateBlobs.js";
import { saveViewStateBlobUseCase } from "./saveViewStateBlobUseCase.js";
import { createRepository } from "./testHelpers.js";

describe("saveViewStateBlobUseCase", () => {
	it("computes the token from the data and upserts it via the repository", () => {
		const repository = createRepository();

		const token = saveViewStateBlobUseCase(
			repository,
			"some-serialized-selection",
		);

		expect(repository.put).toHaveBeenCalledTimes(1);
		expect(repository.put).toHaveBeenCalledWith(
			token,
			"some-serialized-selection",
		);
	});

	it("is idempotent: the same data always yields the same token", () => {
		const repository = createRepository();

		const tokenA = saveViewStateBlobUseCase(repository, "same-selection");
		const tokenB = saveViewStateBlobUseCase(repository, "same-selection");

		expect(tokenA).toBe(tokenB);
	});

	it("accepts blobs at the exact size limit and rejects oversized blobs", () => {
		const repository = createRepository();
		const atLimit = "a".repeat(MAX_VIEW_STATE_BLOB_BYTES);

		const token = saveViewStateBlobUseCase(repository, atLimit);
		expect(token).not.toBe("");
		expect(repository.put).toHaveBeenCalledTimes(1);

		const overLimit = "a".repeat(MAX_VIEW_STATE_BLOB_BYTES + 1);
		expect(() => saveViewStateBlobUseCase(repository, overLimit)).toThrow(
			/exceeds maximum size/,
		);
		expect(repository.put).toHaveBeenCalledTimes(1);
	});
});
