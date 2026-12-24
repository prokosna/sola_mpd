import { isMpdVersionAtLeast } from "../../mpd";
import type { ProfileInput } from "../types/profileTypes";
import type { ValidationResult } from "../types/validationTypes";

export function createValidationResult(
	isValid: boolean,
	message?: string,
): ValidationResult {
	return { isValid, message };
}

export function checkProfileInput(
	existingProfileNames: string[],
	input: ProfileInput,
): ValidationResult | undefined {
	if (existingProfileNames.includes(input.name)) {
		return createValidationResult(false, `${input.name} is already used.`);
	}
	if (input.host === "") {
		return createValidationResult(false, "Host is required.");
	}
	return undefined;
}

export function checkPingedMpdVersion(version: string): ValidationResult {
	if (!isMpdVersionAtLeast(version, "0.21")) {
		return createValidationResult(
			false,
			`MPD version is ${version}: Please use 0.21 or later.`,
		);
	}
	return createValidationResult(true);
}
