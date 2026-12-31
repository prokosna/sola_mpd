import { atom } from "jotai";
import { atomWithStorage, createJSONStorage } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import {
	buildDeviceSettingKey,
	DEVICE_SETTING_KEY_ADVANCED_SEARCH_QUERY_LIMIT,
} from "../../../common";
import { advancedSearchSettingsAtom } from "../../../workspace_settings";
import { fetchAdvancedSearchStats } from "../../application/fetchAdvancedSearchStats";
import {
	DEFAULT_QUERY_LIMIT,
	parseQueryLimit,
} from "../../functions/queryLimit";
import { advancedSearchClientAtom } from "./advancedSearchClientAtom";

export const advancedSearchEndpointAtom = atom<string | undefined>((get) => {
	const endpoint = get(advancedSearchSettingsAtom)?.endpoint;
	return endpoint === undefined || endpoint === "" ? undefined : endpoint;
});

const advancedSearchStatsAsyncAtom = atom(async (get) => {
	const client = get(advancedSearchClientAtom);
	const endpoint = get(advancedSearchEndpointAtom);
	if (endpoint === undefined) {
		return undefined;
	}
	try {
		return await fetchAdvancedSearchStats(client, endpoint);
	} catch (_) {
		return undefined;
	}
});

export const advancedSearchStatsAtom = atomWithSync(
	advancedSearchStatsAsyncAtom,
);

const queryLimitStorage = createJSONStorage<number>();

export const advancedSearchQueryLimitAtom = atomWithStorage<number>(
	buildDeviceSettingKey(DEVICE_SETTING_KEY_ADVANCED_SEARCH_QUERY_LIMIT),
	DEFAULT_QUERY_LIMIT,
	{
		...queryLimitStorage,
		getItem: (key, initialValue) =>
			parseQueryLimit(queryLimitStorage.getItem(key, initialValue)) ??
			initialValue,
	},
	{ getOnInit: true },
);
