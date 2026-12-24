import http from "node:http";
import express from "express";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ResourceHandler } from "./ResourceServer.js";
import { ResourceServerExpress } from "./ResourceServerExpress.js";

const servers: http.Server[] = [];

afterEach(async () => {
	while (servers.length > 0) {
		const server = servers.pop();
		if (server !== undefined) {
			await new Promise<void>((resolve) => server.close(() => resolve()));
		}
	}
});

async function startTestServer(handler: ResourceHandler): Promise<string> {
	const router = express.Router();
	new ResourceServerExpress(router).handle("thing", handler);
	const app = express();
	app.use("/resources", router);
	const server = http.createServer(app);
	servers.push(server);
	await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
	const address = server.address();
	if (address === null || typeof address === "string") {
		throw new Error("Expected TCP address");
	}
	return `http://127.0.0.1:${address.port}/resources`;
}

const ok: ResourceHandler = async ({ params }) => ({
	status: 200,
	body: new TextEncoder().encode(params.get("q") ?? ""),
	contentType: "image/png",
	cacheControl: "private, max-age=60",
});

describe("ResourceServerExpress", () => {
	it("passes the query and writes the response", async () => {
		const base = await startTestServer(ok);

		const res = await fetch(`${base}/thing?q=a%2Fb%20%26`);

		expect(res.status).toBe(200);
		expect(res.headers.get("Content-Type")).toBe("image/png");
		expect(res.headers.get("Cache-Control")).toBe("private, max-age=60");
		expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
		expect(res.headers.get("Cross-Origin-Resource-Policy")).toBe("same-site");
		expect(await res.text()).toBe("a/b &");
	});

	it("answers 204 without a body or content type", async () => {
		const base = await startTestServer(async () => ({
			status: 204,
			cacheControl: "private, max-age=60",
		}));

		const res = await fetch(`${base}/thing`);

		expect(res.status).toBe(204);
		expect(res.headers.get("Content-Type")).toBeNull();
		expect(res.headers.get("Cache-Control")).toBe("private, max-age=60");
		expect(await res.text()).toBe("");
	});

	it.each(["same-origin", "same-site", "none"])("allows %s", async (site) => {
		const base = await startTestServer(ok);

		const res = await fetch(`${base}/thing`, {
			headers: { "Sec-Fetch-Site": site },
		});

		expect(res.status).toBe(200);
	});

	it("rejects cross-site requests without running the handler", async () => {
		const handler = vi.fn(ok);
		const base = await startTestServer(handler);

		const res = await fetch(`${base}/thing`, {
			headers: { "Sec-Fetch-Site": "cross-site" },
		});

		expect(res.status).toBe(403);
		expect(handler).not.toHaveBeenCalled();
	});

	it("answers an uncacheable 500 when the handler throws", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});
		const base = await startTestServer(async () => {
			throw new Error("boom");
		});

		const res = await fetch(`${base}/thing`);

		expect(res.status).toBe(500);
		expect(res.headers.get("Cache-Control")).toBe("no-store");
	});

	it.each(["/other", "", "/thing/extra"])(
		"answers an uncacheable 404 for %j",
		async (path) => {
			const base = await startTestServer(ok);

			const res = await fetch(`${base}${path}`);

			expect(res.status).toBe(404);
			expect(res.headers.get("Cache-Control")).toBe("no-store");
		},
	);

	it("serves GET only", async () => {
		const handler = vi.fn(ok);
		const base = await startTestServer(handler);

		const res = await fetch(`${base}/thing`, { method: "POST" });

		expect(res.status).toBe(404);
		expect(handler).not.toHaveBeenCalled();
	});
});
