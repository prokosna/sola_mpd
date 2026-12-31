import { atom } from "jotai";

import type { DeviceSettingHandle } from "../atoms/deviceSettingAtom";
import { deviceSettingsRepositoryAtom } from "../atoms/deviceSettingsRepositoryAtom";

export function createSetDeviceSettingActionAtom<T>(
	handle: DeviceSettingHandle<T>,
) {
	const { key, overrideAtom } = handle;

	return atom(null, (get, set, value: T) => {
		const repository = get(deviceSettingsRepositoryAtom);
		if (value === undefined) {
			repository.remove(key);
		} else {
			repository.set(key, value);
		}
		set(overrideAtom, { value });
	});
}
