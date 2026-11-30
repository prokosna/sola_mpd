import type { LibraryIndex } from "./LibraryIndex.js";
import type { LibraryIndexRegistry } from "./LibraryIndexRegistry.js";
import {
	LIBRARY_INDEX_SQL_DESCRIPTION,
	LibraryIndexSqlite,
} from "./LibraryIndexSqlite.js";

export class LibraryIndexRegistrySqlite implements LibraryIndexRegistry {
	private readonly indices = new Map<string, LibraryIndexSqlite>();

	forProfile(profileKey: string): LibraryIndex {
		let index = this.indices.get(profileKey);
		if (index === undefined) {
			index = new LibraryIndexSqlite();
			this.indices.set(profileKey, index);
		}
		return index;
	}

	retainProfiles(activeProfileKeys: ReadonlySet<string>): void {
		for (const [key, index] of this.indices) {
			if (!activeProfileKeys.has(key)) {
				index.close();
				this.indices.delete(key);
			}
		}
	}

	describe(): { sql_schema: string; notes: string } {
		return LIBRARY_INDEX_SQL_DESCRIPTION;
	}

	close(): void {
		for (const index of this.indices.values()) {
			index.close();
		}
		this.indices.clear();
	}
}
