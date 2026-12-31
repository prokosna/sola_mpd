import { createSetDeviceSettingActionAtom } from "../../../common";
import { similaritySearchTypeHandle } from "../atoms/similaritySearchAtom";

export const setSimilaritySearchTypeActionAtom =
	createSetDeviceSettingActionAtom(similaritySearchTypeHandle);
