import { createSetDeviceSettingActionAtom } from "../../../common";
import { selectedProfileNameHandle } from "../atoms/selectedProfileNameAtom";

export const setSelectedProfileNameActionAtom =
	createSetDeviceSettingActionAtom(selectedProfileNameHandle);
