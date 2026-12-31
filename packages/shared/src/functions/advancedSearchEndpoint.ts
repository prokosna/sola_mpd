export type AdvancedSearchEndpointValidationResult =
	| { ok: true; endpoint: string }
	| { ok: false; message: string };

/**
 * Validates and normalizes a Lainbow endpoint URL. An empty or whitespace-only
 * string is valid and disables Advanced Search.
 */
export function validateAndNormalizeAdvancedSearchEndpoint(
	raw: string,
): AdvancedSearchEndpointValidationResult {
	const trimmed = raw.trim();
	if (trimmed === "") {
		return { ok: true, endpoint: "" };
	}

	let parsed: URL;
	try {
		parsed = new URL(trimmed);
	} catch {
		return {
			ok: false,
			message: "Endpoint must be a valid http or https URL.",
		};
	}

	if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
		return {
			ok: false,
			message: "Endpoint must use http or https.",
		};
	}

	if (parsed.host === "") {
		return {
			ok: false,
			message: "Endpoint must include a host.",
		};
	}

	if (parsed.username !== "" || parsed.password !== "") {
		return {
			ok: false,
			message: "Endpoint must not include credentials.",
		};
	}

	if (
		parsed.search !== "" ||
		parsed.hash !== "" ||
		trimmed.includes("?") ||
		trimmed.includes("#")
	) {
		return {
			ok: false,
			message: "Endpoint must not include query parameters or fragments.",
		};
	}

	const path = parsed.pathname.replace(/\/+$/, "");
	return {
		ok: true,
		endpoint: `${parsed.origin}${path}`,
	};
}
