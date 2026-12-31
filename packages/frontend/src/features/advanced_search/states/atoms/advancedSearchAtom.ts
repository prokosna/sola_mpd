import { atom } from "jotai";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import {
	createDeviceSettingAtom,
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

export const {
	atom: advancedSearchQueryLimitAtom,
	handle: advancedSearchQueryLimitHandle,
} = createDeviceSettingAtom<number>({
	deviceSettingKey: DEVICE_SETTING_KEY_ADVANCED_SEARCH_QUERY_LIMIT,
	parse: (stored) => parseQueryLimit(stored) ?? DEFAULT_QUERY_LIMIT,
	syncAcrossTabs: true,
});
