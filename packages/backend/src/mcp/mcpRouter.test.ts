import http from "node:http";
import express from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseAllowedOrigins } from "../utils/isAllowedRequestOrigin.js";
import { createMcpRouter } from "./mcpRouter.js";
import type { McpMessageHandler } from "./transports/McpMessageHandler.js";

const servers: http.Server[] = [];

afterEach(async () => {
	while (servers.length > 0) {
		const server = servers.pop();
		if (server !== undefined) {
			await new Promise<void>((resolve) => server.close(() => resolve()));
		}
	}
});

async function startTestServer(allowedOriginsRaw?: string): Promise<{
	port: number;
	handleRequest: ReturnType<typeof vi.fn>;
}> {
	const handleRequest = vi.fn(async (_req, res: http.ServerResponse) => {
		res.statusCode = 200;
		res.setHeader("Content-Type", "application/json");
		res.end(JSON.stringify({ ok: true }));
	});
	const handler: McpMessageHandler = {
		handleRequest,
		close: vi.fn(async () => undefined),
	};
	const app = express();
	app.use(
		"/mcp",
		createMcpRouter(handler, parseAllowedOrigins(allowedOriginsRaw)),
	);
	const server = http.createServer(app);
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	const address = server.address();
	if (address === null || typeof address === "string") {
		throw new Error("Expected TCP address");
	}
	return { port: address.port, handleRequest };
}

describe("createMcpRouter origin check", () => {
	it("rejects cross-origin requests with 403 and names SOLA_ALLOWED_ORIGINS", async () => {
		const { port, handleRequest } = await startTestServer();

		const res = await fetch(`http://127.0.0.1:${port}/mcp`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Origin: "https://evil.example",
			},
			body: "{}",
		});

		expect(res.status).toBe(403);
		await expect(res.json()).resolves.toEqual({
			error:
				"Cross-origin request rejected. Set SOLA_ALLOWED_ORIGINS to allow this origin.",
		});
		expect(handleRequest).not.toHaveBeenCalled();
	});

	it("allows cross-origin requests listed in allowedOrigins", async () => {
		const { port, handleRequest } = await startTestServer(
			"https://inspector.example",
		);

		const res = await fetch(`http://127.0.0.1:${port}/mcp`, {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
				Origin: "https://inspector.example",
			},
			body: "{}",
		});

		expect(res.status).toBe(200);
		expect(handleRequest).toHaveBeenCalledOnce();
	});
});
