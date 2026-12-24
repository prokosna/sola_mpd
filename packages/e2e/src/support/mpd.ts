import { type ChildProcess, spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { getFreePort } from "./freePort.js";
import { repoRoot } from "./paths.js";

/** Where MPD reaches servers the tests start; loopback unless it runs elsewhere. */
export const STREAM_HOST = process.env.SOLA_E2E_STREAM_HOST ?? "127.0.0.1";

export type TestMpdServer = {
	host: string;
	port: number;
	/** Host path of a disposable copy of MPD's music directory, when known. */
	musicDir?: string;
	stop: () => Promise<void>;
};

function sendMpdCommand(
	host: string,
	port: number,
	command: string,
): Promise<string> {
	return new Promise((resolve, reject) => {
		const socket = net.createConnection({ host, port });
		let buffer = "";
		let greeted = false;

		socket.setTimeout(5000);
		socket.on("timeout", () => {
			socket.destroy();
			reject(new Error(`MPD command timed out: ${command}`));
		});
		socket.on("error", (err) => {
			socket.destroy();
			reject(err);
		});
		socket.on("data", (chunk) => {
			buffer += chunk.toString("utf-8");
			if (!greeted) {
				const newlineIdx = buffer.indexOf("\n");
				if (newlineIdx === -1) return;
				const greeting = buffer.slice(0, newlineIdx);
				if (!greeting.startsWith("OK MPD")) {
					socket.destroy();
					reject(new Error(`Unexpected MPD greeting: ${greeting}`));
					return;
				}
				greeted = true;
				buffer = buffer.slice(newlineIdx + 1);
				socket.write(`${command}\n`);
				return;
			}
			if (buffer.endsWith("OK\n") || /^ACK /m.test(buffer)) {
				socket.end();
				resolve(buffer);
			}
		});
	});
}

async function waitForMpdReady(
	host: string,
	port: number,
	timeoutMs = 15_000,
): Promise<void> {
	const deadline = Date.now() + timeoutMs;
	let updated = false;

	while (Date.now() < deadline) {
		try {
			if (!updated) {
				await sendMpdCommand(host, port, "update");
				updated = true;
			}
			const listOutput = await sendMpdCommand(host, port, "listall");
			if (
				listOutput.includes("sample1.flac") &&
				listOutput.includes("sample2.flac") &&
				listOutput.includes("sample3.flac") &&
				listOutput.includes("tags.flac")
			) {
				return;
			}
		} catch {
			// MPD is still starting up.
		}
		await new Promise((resolve) => setTimeout(resolve, 200));
	}

	throw new Error(
		"Timed out waiting for test MPD server to index sample songs",
	);
}

function hasMpdBinary(): boolean {
	const res = spawnSync("mpd", ["--version"], { stdio: "ignore" });
	return res.status === 0;
}

export async function startTestMpdServer(): Promise<TestMpdServer | undefined> {
	if (process.env.SOLA_E2E_MPD_PORT) {
		const host = process.env.SOLA_E2E_MPD_HOST ?? "127.0.0.1";
		const port = Number(process.env.SOLA_E2E_MPD_PORT);
		await waitForMpdReady(host, port);
		return {
			host,
			port,
			musicDir: process.env.SOLA_E2E_MPD_MUSIC_DIR,
			stop: async () => {},
		};
	}

	if (!hasMpdBinary()) {
		if (process.env.SOLA_E2E_REQUIRE_MPD === "1") {
			throw new Error(
				"SOLA_E2E_REQUIRE_MPD=1 is set, but the `mpd` binary is not installed on PATH.",
			);
		}
		return undefined;
	}

	const host = "127.0.0.1";
	const port = await getFreePort();
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "sola-mpd-e2e-mpd-"));
	const playlistsDir = path.join(tmpDir, "playlists");
	fs.mkdirSync(playlistsDir, { recursive: true });

	// A copy, so scenarios can add files without touching the repository.
	const musicDir = path.join(tmpDir, "music");
	fs.cpSync(path.join(repoRoot, "mpd", "music"), musicDir, {
		recursive: true,
	});
	const confPath = path.join(tmpDir, "mpd.conf");
	const conf = [
		`music_directory "${musicDir}"`,
		`playlist_directory "${playlistsDir}"`,
		`db_file "${path.join(tmpDir, "tag_cache")}"`,
		`state_file "${path.join(tmpDir, "state")}"`,
		`sticker_file "${path.join(tmpDir, "sticker.sql")}"`,
		`bind_to_address "${host}"`,
		`port "${port}"`,
		'filesystem_charset "UTF-8"',
		"audio_output {",
		'  type "null"',
		'  name "Test Null Output"',
		'  mixer_type "software"',
		"}",
	].join("\n");
	fs.writeFileSync(confPath, conf, "utf-8");

	const child: ChildProcess = spawn(
		"mpd",
		["--stdout", "--no-daemon", confPath],
		{
			stdio: ["ignore", "pipe", "pipe"],
		},
	);

	let stderr = "";
	child.stderr?.on("data", (chunk: Buffer) => {
		stderr += chunk.toString("utf-8");
	});

	try {
		await waitForMpdReady(host, port);
	} catch (err) {
		child.kill("SIGTERM");
		fs.rmSync(tmpDir, { recursive: true, force: true });
		throw new Error(
			`${err instanceof Error ? err.message : String(err)}\nmpd stderr:\n${stderr}`,
		);
	}

	return {
		host,
		port,
		musicDir,
		stop: async () => {
			if (child.exitCode === null) {
				child.kill("SIGTERM");
				await new Promise<void>((resolve) => {
					const timer = setTimeout(() => {
						child.kill("SIGKILL");
						resolve();
					}, 3000);
					child.once("exit", () => {
						clearTimeout(timer);
						resolve();
					});
				});
			}
			fs.rmSync(tmpDir, { recursive: true, force: true });
		},
	};
}

/** Setup and teardown only; scenarios drive the app through its UI. */
export async function runMpdCommand(
	mpd: TestMpdServer,
	command: string,
): Promise<void> {
	const response = await sendMpdCommand(mpd.host, mpd.port, command);
	if (/^ACK /m.test(response)) {
		throw new Error(`MPD rejected "${command}": ${response.trim()}`);
	}
}
