import { validateSelectSql } from "../functions/validateSelectSql.js";
import type { LibrarySqlResult } from "../services/LibraryIndex.js";
import type { LibraryIndexDeps } from "../types/libraryIndexDeps.js";
import { refreshIndex } from "./refreshIndex.js";

export async function queryLibrarySqlUseCase(
	input: {
		sql: string;
		params: unknown[];
		rowLimit: number;
	} & LibraryIndexDeps,
): Promise<LibrarySqlResult> {
	validateSelectSql(input.sql);
	const index = await refreshIndex(input);
	return index.querySql(input.sql, input.params, input.rowLimit);
}
