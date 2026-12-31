import { describe, expect, it } from "vitest";
import { validateRequiredParameters } from "./pluginParameterValidation";

describe("validateRequiredParameters", () => {
	it("returns undefined when there are no required parameters", () => {
		expect(validateRequiredParameters([], new Map())).toBeUndefined();
	});

	it("returns undefined when all required parameters are non-empty after trimming", () => {
		const values = new Map([
			["token", "secret"],
			["endpoint", " https://example.com "],
		]);

		expect(
			validateRequiredParameters(["token", "endpoint"], values),
		).toBeUndefined();
	});

	it("rejects missing, empty, and whitespace-only required parameters", () => {
		const values = new Map([
			["token", "   "],
			["empty", ""],
			["present", "ok"],
		]);

		expect(
			validateRequiredParameters(
				["token", "empty", "missing", "present"],
				values,
			),
		).toBe("Required parameter(s) cannot be empty: token, empty, missing");
	});
});
