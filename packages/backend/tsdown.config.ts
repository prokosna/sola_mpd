import { defineConfig } from "tsdown";
// release-please bumps only the root version; workspace packages stay at 0.0.0.
import rootPackage from "../../package.json" with { type: "json" };

export default defineConfig({
	entry: ["src/index.ts"],
	platform: "node",
	dts: false,
	define: {
		__APP_VERSION__: JSON.stringify(rootPackage.version),
	},
});
