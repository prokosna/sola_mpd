import { describe, expect, it } from "vitest";
import {
	coverArtCacheControl,
	coverArtCacheKey,
	detectImageMimeType,
	detectWebImageMimeType,
	resolveCoverArtMimeType,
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

describe("detectWebImageMimeType", () => {
	it("accepts the signature of a web image format only", () => {
		expect(detectWebImageMimeType(bytes("GIF89a"))).toBe("image/gif");
		expect(detectWebImageMimeType(bytes("BM", 0, 0))).toBeUndefined();
		expect(detectWebImageMimeType(bytes("<html>"))).toBeUndefined();
	});
});

describe("coverArtCacheKey", () => {
	const server = { host: "a b", port: 6600 };

	it("does not collide when a separator moves between parts", () => {
		expect(coverArtCacheKey(server, "c", "1")).not.toBe(
			coverArtCacheKey({ host: "a", port: 6600 }, "b c", "1"),
		);
	});

	it.each([
		["host", { ...server, host: "other" }, "1"],
		["port", { ...server, port: 6601 }, "1"],
		["database version", server, "2"],
	])("differs by %s", (_label, other, version) => {
		expect(coverArtCacheKey(other, "c", version)).not.toBe(
			coverArtCacheKey(server, "c", "1"),
		);
	});
});

describe("coverArtCacheControl", () => {
	it.each([
		["local", true, "private, max-age=31536000, immutable"],
		["web", true, "private, max-age=86400"],
		[undefined, true, "private, max-age=3600"],
		["local", false, "no-store"],
		["web", false, "no-store"],
		[undefined, false, "no-store"],
	] as const)(
		"with origin %s and current policy %s is %s",
		(origin, isPolicyCurrent, expected) => {
			expect(coverArtCacheControl({ origin, isPolicyCurrent })).toBe(expected);
		},
	);
});
