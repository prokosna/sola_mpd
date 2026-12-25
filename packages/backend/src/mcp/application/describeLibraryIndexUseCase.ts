import type { LibraryIndexRegistry } from "../services/LibraryIndexRegistry.js";

export function describeLibraryIndexUseCase(input: {
	libraryIndexRegistry: LibraryIndexRegistry;
}): { sql_schema: string; notes: string } {
	return input.libraryIndexRegistry.describe();
}
