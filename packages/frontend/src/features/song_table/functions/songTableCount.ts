export function getSongTableCountText(
	visibleCount: number,
	unfilteredCount: number | undefined,
	isGlobalFilterApplied: boolean,
): string | undefined {
	if (
		!isGlobalFilterApplied ||
		unfilteredCount === undefined ||
		unfilteredCount === 0
	) {
		return undefined;
	}
	return `Showing ${visibleCount.toLocaleString("en-US")} of ${unfilteredCount.toLocaleString("en-US")} songs`;
}
