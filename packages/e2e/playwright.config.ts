import { defineConfig } from "@playwright/test";

export default defineConfig({
	testDir: "./src/tests",
	timeout: 60_000,
	retries: 0,
	workers: 1,
	use: {
		screenshot: "only-on-failure",
		trace: "retain-on-failure",
	},
	projects: [
		{ name: "desktop", testMatch: "desktop.test.ts" },
		{ name: "web", testMatch: "web.test.ts" },
	],
});
