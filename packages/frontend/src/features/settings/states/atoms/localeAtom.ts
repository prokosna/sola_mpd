import { atom } from "jotai";

import {
	createDeviceSettingAtom,
	DEVICE_SETTING_KEY_LOCALE,
} from "../../../common";

const localeCandidates = {
	English: "en",
	Chinese: "zh",
	Spanish: "es",
	Arabic: "ar",
	Hindi: "hi",
	Portuguese: "pt",
	French: "fr",
	Russian: "ru",
	Japanese: "ja",
	German: "de",
	Korean: "ko",
	Italian: "it",
	Turkish: "tr",
	Vietnamese: "vi",
	Thai: "th",
	Indonesian: "id",
	Persian: "fa",
	Dutch: "nl",
	Swedish: "sv",
	Polish: "pl",
	Tamil: "ta",
	Urdu: "ur",
	Hebrew: "he",
};

export const supportedLocalesAtom = atom((_) => {
	const supportedLocaleTags = Intl.Collator.supportedLocalesOf(
		Object.values(localeCandidates),
	);

	return Object.fromEntries(
		Object.entries(localeCandidates).filter(([, localeTag]) =>
			supportedLocaleTags.includes(localeTag),
		),
	);
});

export const { atom: localeAtom, handle: localeHandle } =
	createDeviceSettingAtom<string>({
		deviceSettingKey: DEVICE_SETTING_KEY_LOCALE,
		parse: (stored) =>
			typeof stored === "string" && stored !== "" ? stored : "en",
		syncAcrossTabs: true,
	});

export const localeCollatorAtom = atom((get) => {
	const locale = get(localeAtom);
	return new Intl.Collator(locale, {
		usage: "sort",
		sensitivity: "base",
		ignorePunctuation: true,
		numeric: true,
	});
});
