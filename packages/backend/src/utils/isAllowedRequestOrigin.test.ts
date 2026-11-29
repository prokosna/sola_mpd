import { describe, expect, it } from "vitest";
import { isAllowedRequestOrigin } from "./isAllowedRequestOrigin.js";

describe("isAllowedRequestOrigin", () => {
	it("allows non-browser requests that omit the Origin header", () => {
		expect(isAllowedRequestOrigin({ host: "localhost:3000" })).toBe(true);
	});

	it("allows same-host browser requests across LAN IPs, hostnames, and reverse proxies", () => {
		expect(
			isAllowedRequestOrigin({
				origin: "http://192.168.1.50:3000",
				host: "192.168.1.50:3000",
			}),
		).toBe(true);
		expect(
			isAllowedRequestOrigin({
				origin: "https://mpd.example.com",
				host: "127.0.0.1:3000",
				"x-forwarded-host": "mpd.example.com, proxy.internal",
			}),
		).toBe(true);
	});

	it("allows loopback port differences for local Vite dev proxying", () => {
		expect(
			isAllowedRequestOrigin({
				origin: "http://localhost:5173",
				host: "localhost:3000",
			}),
		).toBe(true);
		expect(
			isAllowedRequestOrigin({
				origin: "http://localhost:5173",
				host: "127.0.0.1:3000",
			}),
		).toBe(true);
	});

	it("rejects cross-origin websites, null origins, and non-HTTP schemes", () => {
		expect(
			isAllowedRequestOrigin({
				origin: "https://evil.example",
				host: "localhost:3000",
			}),
		).toBe(false);
		expect(
			isAllowedRequestOrigin({
				origin: "https://evil.example",
				host: "192.168.1.50:3000",
			}),
		).toBe(false);
		expect(
			isAllowedRequestOrigin({
				origin: "null",
				host: "localhost:3000",
			}),
		).toBe(false);
		expect(
			isAllowedRequestOrigin({
				origin: "chrome-extension://abcdef",
				host: "localhost:3000",
			}),
		).toBe(false);
		expect(
			isAllowedRequestOrigin({
				origin: "http://192.168.1.50:3000",
			}),
		).toBe(false);
	});
});
