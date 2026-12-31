export function validateRequiredParameters(
	requiredParameters: readonly string[],
	parameterValues: ReadonlyMap<string, string>,
): string | undefined {
	const missing = requiredParameters.filter(
		(key) => (parameterValues.get(key) ?? "").trim() === "",
	);
	if (missing.length === 0) {
		return undefined;
	}
	return `Required parameter(s) cannot be empty: ${missing.join(", ")}`;
}
