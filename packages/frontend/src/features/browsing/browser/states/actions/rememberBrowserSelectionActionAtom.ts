import { createRememberSelectionActionAtom } from "../../../common/states/actions/createRememberSelectionActionAtom";
import { rememberedBrowserSelectionHandle } from "../atoms/rememberedBrowserSelectionAtom";

export const rememberBrowserSelectionActionAtom =
	createRememberSelectionActionAtom(rememberedBrowserSelectionHandle);
