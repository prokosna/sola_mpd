import { describe, expect, it } from "vitest";
import { isAllowedSessionPermission } from "./permissions.js";

describe("isAllowedSessionPermission", () => {
	it.each(["sola://app", "sola://app/", "sola://app/index.html"])(
		"allows clipboard-sanitized-write for %s",
		(url) => {
			expect(isAllowedSessionPermission("clipboard-sanitized-write", url)).toBe(
				true,
			);
		},
	);

	it.each([
		"sola://other",
		"sola://other/",
		"sola://evil.example/index.html",
		"http://app/",
		"https://app/",
		"file:///index.html",
		"",
		"not-a-url",
	])("denies clipboard-sanitized-write for %s", (url) => {
		expect(isAllowedSessionPermission("clipboard-sanitized-write", url)).toBe(
			false,
		);
	});

	it.each([
		"media",
		"geolocation",
		"notifications",
		"clipboard-read",
		"display-capture",
		"openExternal",
		"unknown",
	])("denies %s even on sola://app/", (permission) => {
		expect(isAllowedSessionPermission(permission, "sola://app/")).toBe(false);
	});
});
