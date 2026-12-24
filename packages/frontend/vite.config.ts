/// <reference types="vitest" />

import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// release-please bumps only the root version; workspace packages stay at 0.0.0.
import rootPackage from "../../package.json" with { type: "json" };

// https://vitejs.dev/config/
export default defineConfig({
	plugins: [react()],
	define: {
		__APP_VERSION__: JSON.stringify(rootPackage.version),
	},
	server: {
		proxy: {
			"/io": {
				target: "ws://localhost:3000",
				ws: true,
			},
			"/resources": "http://localhost:3000",
		},
	},
	test: {
		globals: true,
		environment: "happy-dom",
	},
});
