import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "tsdown";
// release-please bumps only the root version; workspace packages stay at 0.0.0.
import rootPackage from "../../package.json" with { type: "json" };

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig([
	{
		entry: {
			"main/index": "src/main/index.ts",
		},
		platform: "node",
		dts: false,
		define: {
			__APP_VERSION__: JSON.stringify(rootPackage.version),
		},
		deps: {
			neverBundle: ["electron"],
			alwaysBundle: [/^(?!electron$).*/],
		},
		alias: {
			"#backend": path.resolve(__dirname, "../backend/src"),
		},
	},
	{
		entry: {
			"preload/index": "src/preload/index.ts",
		},
		format: "cjs",
		platform: "node",
		dts: false,
		deps: { neverBundle: ["electron"] },
	},
]);
