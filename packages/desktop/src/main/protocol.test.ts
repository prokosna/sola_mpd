import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
	isAllowedAppUrl,
	resolveRendererFilePath,
	resolveResourceName,
} from "./protocol.js";

describe("resolveRendererFilePath", () => {
	const root = path.resolve("/app/renderer");

	it("returns existing file path for static assets", async () => {
		const target = path.join(root, "assets", "main.js");
		const resolved = await resolveRendererFilePath(
			root,
			"sola://app/assets/main.js",
			async (p) => {
				if (p === target) return { isDirectory: () => false };
				throw new Error("ENOENT");
			},
		);

		expect(resolved).toBe(target);
	});

	it("serves index.html for directory paths", async () => {
		const resolved = await resolveRendererFilePath(
			root,
			"sola://app/",
			async () => ({ isDirectory: () => true }),
		);

		expect(resolved).toBe(path.join(root, "index.html"));
	});

	it("falls back to index.html for SPA routes that do not exist on disk", async () => {
		const resolved = await resolveRendererFilePath(
			root,
			"sola://app/home/all-songs",
			async () => {
				throw new Error("ENOENT");
			},
		);

		expect(resolved).toBe(path.join(root, "index.html"));
	});

	it("blocks backslash path traversal before touching the filesystem", async () => {
		// `sola` is a non-special scheme so URL parsing preserves backslashes;
		// `..` only escapes after backslash normalization.
		const statFn = vi.fn(async () => ({ isDirectory: () => false }));
		const resolved = await resolveRendererFilePath(
			root,
			"sola://app/..\\..\\etc\\passwd",
			statFn,
		);

		expect(resolved).toBe(path.join(root, "index.html"));
		expect(statFn).not.toHaveBeenCalled();
	});

	it("normalizes backslashes in request URLs", async () => {
		const target = path.join(root, "assets", "logo.png");
		const resolved = await resolveRendererFilePath(
			root,
			"sola://app/assets\\logo.png",
			async (p) => {
				if (p === target) return { isDirectory: () => false };
				throw new Error("ENOENT");
			},
		);

		expect(resolved).toBe(target);
	});
});

describe("resolveResourceName", () => {
	it("returns the resource name", () => {
		expect(
			resolveResourceName("sola://app/resources/cover-art?path=a%2Fb"),
		).toBe("cover-art");
	});

	it.each([
		"sola://app/",
		"sola://app/resources",
		"sola://app/assets/resources/main.js",
		"sola://app/resources/../index.html",
		"sola://other/resources/cover-art",
		"http://app/resources/cover-art",
	])("leaves %s to the renderer files", (url) => {
		expect(resolveResourceName(url)).toBeUndefined();
	});
});

describe("isAllowedAppUrl", () => {
	it.each([
		"sola://app/",
		"sola://app/assets/main.js",
		"sola://app/resources/cover-art?path=a",
	])("allows %s", (url) => {
		expect(isAllowedAppUrl(url)).toBe(true);
	});

	it.each([
		"sola://other/assets/main.js",
		"sola://evil.example/resources/cover-art",
		"http://app/",
		"https://app/",
		"not-a-url",
	])("rejects %s", (url) => {
		expect(isAllowedAppUrl(url)).toBe(false);
	});
});
