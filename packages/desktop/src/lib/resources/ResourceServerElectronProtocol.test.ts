import { describe, expect, it, vi } from "vitest";
import type { ResourceHandler } from "#backend/lib/resources/ResourceServer.js";
import { ResourceServerElectronProtocol } from "./ResourceServerElectronProtocol.js";

const ok: ResourceHandler = async ({ params }) => ({
	status: 200,
	body: new TextEncoder().encode(params.get("q") ?? ""),
	contentType: "image/png",
	cacheControl: "private, max-age=60",
});

function request(handler: ResourceHandler, name = "thing", init?: RequestInit) {
	const server = new ResourceServerElectronProtocol();
	server.handle("thing", handler);
	return server.respond(
		name,
		new Request(`sola://app/resources/${name}?q=a%2Fb%20%26`, init),
	);
}

describe("ResourceServerElectronProtocol", () => {
	it("passes the query and builds the response", async () => {
		const res = await request(ok);

		expect(res.status).toBe(200);
		expect(res.headers.get("Content-Type")).toBe("image/png");
		expect(res.headers.get("Cache-Control")).toBe("private, max-age=60");
		expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
		expect(await res.text()).toBe("a/b &");
	});

	it("answers 204 without a body or content type", async () => {
		const res = await request(async () => ({
			status: 204,
			cacheControl: "private, max-age=60",
		}));

		expect(res.status).toBe(204);
		expect(res.body).toBeNull();
		expect(res.headers.get("Content-Type")).toBeNull();
		expect(res.headers.get("Cache-Control")).toBe("private, max-age=60");
	});

	it("answers an uncacheable 500 when the handler throws", async () => {
		vi.spyOn(console, "error").mockImplementation(() => {});

		const res = await request(async () => {
			throw new Error("boom");
		});

		expect(res.status).toBe(500);
		expect(res.headers.get("Cache-Control")).toBe("no-store");
	});

	it("answers 404 for an unknown resource", async () => {
		expect((await request(ok, "other")).status).toBe(404);
	});

	it("serves GET only", async () => {
		const handler = vi.fn(ok);

		const res = await request(handler, "thing", { method: "POST" });

		expect(res.status).toBe(405);
		expect(handler).not.toHaveBeenCalled();
	});
});
