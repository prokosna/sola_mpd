export function parseNumericEnum<T extends number>(
	value: unknown,
	enumObject: Record<string, string | number>,
	fallback: T,
): T {
	if (typeof value !== "number" || !Number.isInteger(value)) {
		return fallback;
	}
	const isValid = Object.values(enumObject).some(
		(enumValue) => typeof enumValue === "number" && enumValue === value,
	);
	return isValid ? (value as T) : fallback;
}
