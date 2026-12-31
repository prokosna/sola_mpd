import { createSetDeviceSettingActionAtom } from "../../../common";
import { textToMusicTypeHandle } from "../atoms/textToMusicSearchAtom";

export const setTextToMusicTypeActionAtom = createSetDeviceSettingActionAtom(
	textToMusicTypeHandle,
);
