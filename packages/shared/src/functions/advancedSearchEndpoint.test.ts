import { describe, expect, it } from "vitest";

import { validateAndNormalizeAdvancedSearchEndpoint } from "./advancedSearchEndpoint.js";

describe("validateAndNormalizeAdvancedSearchEndpoint", () => {
	it.each([
		["", ""],
		["   \t\n ", ""],
		["http://localhost:8000", "http://localhost:8000"],
		["http://localhost:8000/", "http://localhost:8000"],
		["  https://lainbow.example.com///  ", "https://lainbow.example.com"],
		["http://host/lainbow/", "http://host/lainbow"],
		["https://host:8443/sub/path///", "https://host:8443/sub/path"],
		["http://[2001:db8::1]:8000/", "http://[2001:db8::1]:8000"],
	])("accepts and normalizes %j to %j", (input, expected) => {
		expect(validateAndNormalizeAdvancedSearchEndpoint(input)).toEqual({
			ok: true,
			endpoint: expected,
		});
	});

	it.each([
		"not a url",
		"localhost:8000",
		"http://",
		"file:///etc/passwd",
		"ftp://example.com",
		"javascript:alert(1)",
		"http://user:pass@localhost:8000",
		"http://user@localhost:8000",
		"http://localhost:8000?foo=bar",
		"http://localhost:8000?",
		"http://localhost:8000#section",
		"http://localhost:8000#",
	])("rejects invalid endpoint %j", (input) => {
		const result = validateAndNormalizeAdvancedSearchEndpoint(input);
		expect(result.ok).toBe(false);
		if (!result.ok) {
			expect(result.message.length).toBeGreaterThan(0);
		}
	});
});
