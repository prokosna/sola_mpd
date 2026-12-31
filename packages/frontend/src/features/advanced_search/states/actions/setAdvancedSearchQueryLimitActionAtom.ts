import { createSetDeviceSettingActionAtom } from "../../../common";
import { advancedSearchQueryLimitHandle } from "../atoms/advancedSearchAtom";

export const setAdvancedSearchQueryLimitActionAtom =
	createSetDeviceSettingActionAtom(advancedSearchQueryLimitHandle);
