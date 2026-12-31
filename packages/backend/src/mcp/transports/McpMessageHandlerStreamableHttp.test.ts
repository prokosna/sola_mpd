import http from "node:http";
import express from "express";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	makeLibraryIndexRegistry,
	makeMpdClient,
	makeMpdProfileStateRepository,
	makeMpdResponse,
} from "../application/testHelpers.js";
import { createMcpRouter } from "../mcpRouter.js";
import { McpMessageHandlerStreamableHttp } from "./McpMessageHandlerStreamableHttp.js";
import { makeRadioStationToolDeps } from "./testHelpers.js";

const servers: http.Server[] = [];
const handlers: McpMessageHandlerStreamableHttp[] = [];

afterEach(async () => {
	while (handlers.length > 0) {
		await handlers.pop()?.close();
	}
	while (servers.length > 0) {
		const server = servers.pop();
		if (server !== undefined) {
			await new Promise<void>((resolve) => server.close(() => resolve()));
		}
	}
	vi.restoreAllMocks();
});

describe("McpMessageHandlerStreamableHttp", () => {
	it("reports the provided appVersion in MCP initialize serverInfo", async () => {
		const handler = new McpMessageHandlerStreamableHttp(
			{
				mpdClient: makeMpdClient(() => makeMpdResponse({})),
				libraryIndexRegistry: makeLibraryIndexRegistry(),
				mpdProfileStateRepository: makeMpdProfileStateRepository(),
				...makeRadioStationToolDeps(),
			},
			"1.2.3-test",
		);
		handlers.push(handler);

		const app = express();
		app.use("/mcp", createMcpRouter(handler));
		const server = http.createServer(app);
		servers.push(server);
		await new Promise<void>((resolve) =>
			server.listen(0, "127.0.0.1", resolve),
		);
		const address = server.address();
		if (address === null || typeof address === "string") {
			throw new Error("Expected TCP address");
		}

		const res = await fetch(`http://127.0.0.1:${address.port}/mcp`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Accept: "application/json, text/event-stream",
			},
			body: JSON.stringify({
				jsonrpc: "2.0",
				id: 1,
				method: "initialize",
				params: {
					protocolVersion: "2025-03-26",
					capabilities: {},
					clientInfo: { name: "test-client", version: "0.0.1" },
				},
			}),
		});

		expect(res.status).toBe(200);
		const text = await res.text();
		const dataLine = text.split("\n").find((line) => line.startsWith("data: "));
		const payload = JSON.parse(
			dataLine ? dataLine.slice("data: ".length) : text,
		) as {
			result?: { serverInfo?: { name?: string; version?: string } };
		};
		expect(payload.result?.serverInfo).toMatchObject({
			name: "sola-mpd",
			version: "1.2.3-test",
		});
	});
});
