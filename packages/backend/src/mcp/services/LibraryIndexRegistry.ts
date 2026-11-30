import type { LibraryIndex } from "./LibraryIndex.js";

export interface LibraryIndexRegistry {
	/** Returns the isolated mirror for `profileKey`, creating it on first use. */
	forProfile(profileKey: string): LibraryIndex;

	/** Closes and removes mirrors whose profile key is not in `activeProfileKeys`. */
	retainProfiles(activeProfileKeys: ReadonlySet<string>): void;

	/** Human-readable schema for use in tool descriptions. */
	describe(): { sql_schema: string; notes: string };

	close(): void;
}
