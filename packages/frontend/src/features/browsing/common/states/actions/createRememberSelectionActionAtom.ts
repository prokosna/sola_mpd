import { createSetDeviceSettingActionAtom } from "../../../../common";
import type { RememberedSelectionHandle } from "../atoms/rememberedSelectionAtom";

export function createRememberSelectionActionAtom(
	handle: RememberedSelectionHandle,
) {
	return createSetDeviceSettingActionAtom(handle);
}
