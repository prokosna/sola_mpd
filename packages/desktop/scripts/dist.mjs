import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const electronBuilderCli = require.resolve("electron-builder/cli.js");
const rootPkgPath = resolve(here, "../../../package.json");
const { version } = JSON.parse(readFileSync(rootPkgPath, "utf8"));

const result = spawnSync(
	process.execPath,
	[
		electronBuilderCli,
		`--config.extraMetadata.version=${version}`,
		...process.argv.slice(2),
	],
	{ stdio: "inherit" },
);

process.exit(result.status ?? 1);
