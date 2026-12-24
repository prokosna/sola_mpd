import { describe, expect, it } from "vitest";
import {
	coverArtCacheControl,
	coverArtCacheKey,
	detectImageMimeType,
	resolveCoverArtMimeType,
	selectCoverArtSources,
} from "./coverArtFunctions.js";

const bytes = (...parts: (string | number)[]) =>
	new Uint8Array(
		parts.flatMap((part) =>
			typeof part === "number" ? [part] : [...part].map((c) => c.charCodeAt(0)),
		),
	);

describe("detectImageMimeType", () => {
	it.each([
		["image/jpeg", bytes(0xff, 0xd8, 0xff, 0xe0)],
		["image/png", bytes(0x89, "PNG", 0x0d, 0x0a, 0x1a, 0x0a)],
		["image/gif", bytes("GIF87a")],
		["image/gif", bytes("GIF89a")],
		["image/webp", bytes("RIFF", 0, 0, 0, 0, "WEBP")],
		["image/bmp", bytes("BM", 0, 0)],
	])("detects %s", (mimeType, data) => {
		expect(detectImageMimeType(data)).toBe(mimeType);
	});

	it.each([
		["empty data", bytes()],
		["a truncated signature", bytes(0xff, 0xd8)],
		["a non-WebP RIFF file", bytes("RIFF", 0, 0, 0, 0, "WAVE")],
		["text", bytes("<svg></svg>")],
	])("returns undefined for %s", (_label, data) => {
		expect(detectImageMimeType(data)).toBeUndefined();
	});
});

describe("resolveCoverArtMimeType", () => {
	it("prefers the sniffed type over the reported one", () => {
		expect(resolveCoverArtMimeType(bytes("GIF89a"), "image/png")).toBe(
			"image/gif",
		);
	});

	it("falls back to a reported image type", () => {
		expect(resolveCoverArtMimeType(bytes("????"), "image/avif")).toBe(
			"image/avif",
		);
	});

	it("accepts a reported type in any case, lowercased", () => {
		expect(resolveCoverArtMimeType(bytes("????"), "IMAGE/AVIF")).toBe(
			"image/avif",
		);
	});

	it("rejects empty data despite a reported image type", () => {
		expect(resolveCoverArtMimeType(bytes(), "image/png")).toBeUndefined();
	});

	it.each(["image/", "image/png\0", "image/p ng", "image/\u753b"])(
		"rejects the malformed reported type %j",
		(reported) => {
			expect(resolveCoverArtMimeType(bytes("????"), reported)).toBeUndefined();
		},
	);

	it("rejects unknown data without a reported image type", () => {
		expect(resolveCoverArtMimeType(bytes("????"))).toBeUndefined();
		expect(resolveCoverArtMimeType(bytes("????"), "text/html")).toBeUndefined();
	});
});

describe("coverArtCacheKey", () => {
	const server = { host: "a b", port: 6600 };

	it("does not collide when a separator moves between parts", () => {
		expect(coverArtCacheKey(server, "c", "1", "w0")).not.toBe(
			coverArtCacheKey({ host: "a", port: 6600 }, "b c", "1", "w0"),
		);
	});

	it.each([
		["host", { ...server, host: "other" }],
		["port", { ...server, port: 6601 }],
	])("differs by server %s", (_label, other) => {
		expect(coverArtCacheKey(other, "c", "1", "w0")).not.toBe(
			coverArtCacheKey(server, "c", "1", "w0"),
		);
	});

	it("differs by policy tag", () => {
		expect(coverArtCacheKey(server, "c", "1", "w1")).not.toBe(
			coverArtCacheKey(server, "c", "1", "w0"),
		);
	});
});

describe("selectCoverArtSources", () => {
	const local = { kind: "local" as const };
	const web = { kind: "web" as const };

	it.each([
		["disabled", { webSourcesEnabled: false }, [local]],
		["unset", undefined, [local]],
		["enabled", { webSourcesEnabled: true }, [web, local]],
	])("keeps the order when web sources are %s", (_label, policy, expected) => {
		expect(selectCoverArtSources([web, local], policy)).toEqual(expected);
	});
});

describe("coverArtCacheControl", () => {
	it.each([
		[true, true, "private, max-age=31536000, immutable"],
		[false, true, "private, max-age=3600"],
		[true, false, "no-store"],
		[false, false, "no-store"],
	])(
		"with found %s and current policy %s is %s",
		(found, isPolicyCurrent, expected) => {
			expect(coverArtCacheControl({ found, isPolicyCurrent })).toBe(expected);
		},
	);
});
