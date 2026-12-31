import { AdvancedSearchCommand_TextToMusicType } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { atom } from "jotai";
import { atomWithRefresh } from "jotai/utils";

import { atomWithSync } from "../../../../lib/jotai/atomWithSync";
import {
	createDeviceSettingAtom,
	DEVICE_SETTING_KEY_TEXT_TO_MUSIC_TYPE,
} from "../../../common";
import { currentMpdProfileAtom } from "../../../profile/states/atoms/mpdProfileAtom";
import { searchSongsByText } from "../../application/searchSongsByText";
import { parseNumericEnum } from "../../functions/parseNumericEnum";
import type { TextToMusicSearchResult } from "../../functions/textToMusicSearch";
import {
	advancedSearchEndpointAtom,
	advancedSearchQueryLimitAtom,
} from "./advancedSearchAtom";
import { advancedSearchClientAtom } from "./advancedSearchClientAtom";

export const textToMusicSearchTextAtom = atom("");

export const { atom: textToMusicTypeAtom, handle: textToMusicTypeHandle } =
	createDeviceSettingAtom<AdvancedSearchCommand_TextToMusicType>({
		deviceSettingKey: DEVICE_SETTING_KEY_TEXT_TO_MUSIC_TYPE,
		parse: (stored) =>
			parseNumericEnum(
				stored,
				AdvancedSearchCommand_TextToMusicType,
				AdvancedSearchCommand_TextToMusicType.MUQ_MULAN,
			),
		syncAcrossTabs: true,
	});

export const textToMusicSearchQueryAtom = atom((get) => {
	const text = get(textToMusicSearchTextAtom);

	const regex = /^[a-zA-Z0-9 ]*$/;
	if (!regex.test(text)) {
		return "";
	}

	const chunks = text.split(" ");
	const tokens = chunks.map((v) => v.trim()).filter((v) => v !== "");
	return tokens.join(" ");
});

export const textToMusicSearchSongsAsyncAtom = atomWithRefresh(
	async (get): Promise<TextToMusicSearchResult> => {
		try {
			const query = get(textToMusicSearchQueryAtom);
			const profile = get(currentMpdProfileAtom);
			const client = get(advancedSearchClientAtom);
			const endpoint = get(advancedSearchEndpointAtom);
			const limit = get(advancedSearchQueryLimitAtom);
			const textToMusicType = get(textToMusicTypeAtom);

			if (profile === undefined || endpoint === undefined || query === "") {
				return { kind: "songs", songs: [] };
			}

			return await searchSongsByText(
				profile,
				endpoint,
				client,
				query,
				limit,
				textToMusicType,
			);
		} catch (err) {
			return {
				kind: "error",
				message: err instanceof Error ? err.message : String(err),
			};
		}
	},
);

export const textToMusicSearchSongsAtom = atomWithSync(
	textToMusicSearchSongsAsyncAtom,
);
