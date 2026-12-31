import {
	createDeviceSettingAtom,
	DEVICE_SETTING_KEY_SELECTED_PROFILE_NAME,
} from "../../../common";

export const {
	atom: selectedProfileNameAtom,
	handle: selectedProfileNameHandle,
} = createDeviceSettingAtom<string | undefined>({
	deviceSettingKey: DEVICE_SETTING_KEY_SELECTED_PROFILE_NAME,
	parse: (stored) => (typeof stored === "string" ? stored : undefined),
});
