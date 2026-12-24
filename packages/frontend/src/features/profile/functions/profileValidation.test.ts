import { describe, expect, it } from "vitest";
import {
	checkPingedMpdVersion,
	checkProfileInput,
	createValidationResult,
} from "./profileValidation";

describe("createValidationResult", () => {
	it("should create a valid result", () => {
		const result = createValidationResult(true);
		expect(result.isValid).toBe(true);
		expect(result.message).toBeUndefined();
	});

	it("should create an invalid result with message", () => {
		const result = createValidationResult(false, "Error occurred");
		expect(result.isValid).toBe(false);
		expect(result.message).toBe("Error occurred");
	});
});

describe("checkProfileInput", () => {
	const input = { name: "new", host: "localhost", port: 6600 };

	it("rejects a used name and an empty host", () => {
		expect(checkProfileInput(["new"], input)?.isValid).toBe(false);
		expect(checkProfileInput([], { ...input, host: "" })?.isValid).toBe(false);
		expect(checkProfileInput([], input)).toBeUndefined();
	});
});

describe("checkPingedMpdVersion", () => {
	it("requires MPD 0.21 or later", () => {
		expect(checkPingedMpdVersion("0.20.0").isValid).toBe(false);
		expect(checkPingedMpdVersion("0.21.0").isValid).toBe(true);
	});
});
