import type { Page } from "@playwright/test";

/** A running app under test, independent of how it is hosted. */
export type TargetSession = {
	readonly page: Page;
	readonly errors: string[];
	/** Reloads the page, keeping the app process and its persisted state. */
	reload: () => Promise<void>;
	/** Closes the app and opens it again over the same persisted state. */
	restart: () => Promise<void>;
	close: () => Promise<void>;
};
