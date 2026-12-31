import { createSetDeviceSettingActionAtom } from "../../../common";
import { localeHandle } from "../atoms/localeAtom";

/**
 * Sets the locale used for language-aware sorting and persists it to the
 * device settings repository.
 */
export const setLocaleActionAtom =
	createSetDeviceSettingActionAtom(localeHandle);
