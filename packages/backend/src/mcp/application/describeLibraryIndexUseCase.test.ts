import { describe, expect, it, vi } from "vitest";
import { describeLibraryIndexUseCase } from "./describeLibraryIndexUseCase.js";
import { makeLibraryIndex, makeLibraryIndexRegistry } from "./testHelpers.js";

describe("describeLibraryIndexUseCase", () => {
	it("delegates to libraryIndexRegistry.describe()", () => {
		const description = {
			sql_schema: "CREATE TABLE songs (uri TEXT);",
			notes: "Read-only mirror.",
		};
		const index = makeLibraryIndex({
			describe: vi.fn(() => description),
		});
		const libraryIndexRegistry = makeLibraryIndexRegistry(index);

		const result = describeLibraryIndexUseCase({ libraryIndexRegistry });

		expect(result).toEqual(description);
		expect(libraryIndexRegistry.describe).toHaveBeenCalledOnce();
	});
});
