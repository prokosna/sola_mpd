import type { FilterCondition } from "@sola_mpd/shared/src/models/filter_pb.js";

import type { BrowserFilterView } from "../types/browserFilterView";

import { convertBrowserFilterToCondition } from "./browserFilter";

export function convertBrowserFiltersToConditions(
	browserFilters: BrowserFilterView[],
): FilterCondition[] {
	return browserFilters
		.map((filter) =>
			convertBrowserFilterToCondition(filter.tag, filter.selectedValues),
		)
		.filter((condition) => condition !== undefined) as FilterCondition[];
}
