import { createRememberSelectionActionAtom } from "../../../common/states/actions/createRememberSelectionActionAtom";
import { rememberedRecentlyAddedSelectionHandle } from "../atoms/rememberedRecentlyAddedSelectionAtom";

export const rememberRecentlyAddedSelectionActionAtom =
	createRememberSelectionActionAtom(rememberedRecentlyAddedSelectionHandle);
