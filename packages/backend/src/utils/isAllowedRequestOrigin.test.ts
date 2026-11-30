import { describe, expect, it, vi } from "vitest";
import {
	createOriginRejectionLogger,
	isAllowedRequestOrigin,
	parseAllowedOrigins,
} from "./isAllowedRequestOrigin.js";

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

	it("allows configured reverse-proxy origins even when Host is rewritten to upstream", () => {
		const allowedOrigins = parseAllowedOrigins(
			"https://mpd.example.com/, https://music.internal:8443",
		);
		expect(
			isAllowedRequestOrigin(
				{
					origin: "https://mpd.example.com",
					host: "127.0.0.1:3000",
				},
				allowedOrigins,
			),
		).toBe(true);
		expect(
			isAllowedRequestOrigin(
				{
					origin: "https://music.internal:8443",
					host: "127.0.0.1:3000",
				},
				allowedOrigins,
			),
		).toBe(true);
		expect(
			isAllowedRequestOrigin(
				{
					origin: "https://evil.example",
					host: "127.0.0.1:3000",
				},
				allowedOrigins,
			),
		).toBe(false);
	});

	it("supports wildcard '*' in parseAllowedOrigins while still rejecting non-HTTP origins", () => {
		const allowedOrigins = parseAllowedOrigins(" * ");
		expect(
			isAllowedRequestOrigin(
				{
					origin: "https://anywhere.example",
					host: "127.0.0.1:3000",
				},
				allowedOrigins,
			),
		).toBe(true);
		expect(
			isAllowedRequestOrigin(
				{
					origin: "null",
					host: "127.0.0.1:3000",
				},
				allowedOrigins,
			),
		).toBe(false);
	});

	it("logs rejected Socket.IO origins once per origin and mentions SOLA_ALLOWED_ORIGINS", () => {
		const warn = vi.fn();
		const logRejected = createOriginRejectionLogger(warn);

		logRejected("http://localhost:6274");
		logRejected("http://localhost:6274");
		logRejected("https://mpd.example.com");

		expect(warn).toHaveBeenCalledTimes(2);
		expect(warn.mock.calls[0]?.[0]).toContain("http://localhost:6274");
		expect(warn.mock.calls[0]?.[0]).toContain("SOLA_ALLOWED_ORIGINS");
	});
});
