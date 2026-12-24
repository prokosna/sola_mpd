import http from "node:http";
import type { AddressInfo } from "node:net";

import { STREAM_HOST } from "./mpd.js";

export type PlaylistServer = { url: string; stop: () => Promise<void> };

/** Serves a `.pls` naming two mirrors of a stream that is never fetched. */
export async function startPlaylistServer(): Promise<PlaylistServer> {
	let origin = "";
	const server = http.createServer((request, response) => {
		if (request.url !== "/station.pls") {
			response.writeHead(404).end();
			return;
		}
		const body = [
			"[playlist]",
			"NumberOfEntries=2",
			`File1=${origin}/mirror1/sample1.flac`,
			`File2=${origin}/mirror2/sample1.flac`,
			"Version=2",
			"",
		].join("\n");
		// MPD 0.24 stops responding altogether on a chunked playlist response.
		response.writeHead(200, {
			"Content-Type": "audio/x-scpls",
			"Content-Length": Buffer.byteLength(body),
		});
		response.end(body);
	});
	await new Promise<void>((resolve, reject) => {
		server.once("error", reject);
		// STREAM_HOST may be a name for this machine that no local interface has.
		const bindHost = STREAM_HOST === "127.0.0.1" ? STREAM_HOST : "0.0.0.0";
		server.listen(0, bindHost, resolve);
	});
	origin = `http://${STREAM_HOST}:${(server.address() as AddressInfo).port}`;

	return {
		url: `${origin}/station.pls`,
		stop: () =>
			new Promise<void>((resolve) => {
				server.close(() => resolve());
				server.closeAllConnections();
			}),
	};
}
