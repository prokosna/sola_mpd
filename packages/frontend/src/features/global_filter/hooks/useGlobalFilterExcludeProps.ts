import { useAtomValue, useSetAtom } from "jotai";
import { type KeyboardEvent, useCallback, useState } from "react";

import { useUserDeviceType } from "../../user_device";
import { setGlobalFilterExcludeTextActionAtom } from "../states/actions/setGlobalFilterExcludeTextActionAtom";
import {
	globalFilterExcludeTermsAtom,
	globalFilterExcludeTextAtom,
} from "../states/atoms/globalFilterAtom";
import { useDebouncedApply } from "./useDebouncedApply";

export function useGlobalFilterExcludeProps() {
	const excludeText = useAtomValue(globalFilterExcludeTextAtom);
	const excludeTerms = useAtomValue(globalFilterExcludeTermsAtom);
	const setExcludeText = useSetAtom(setGlobalFilterExcludeTextActionAtom);
	const { schedule, flush, applyNow } = useDebouncedApply(setExcludeText);
	const userDeviceType = useUserDeviceType();

	const [isOpened, setIsOpened] = useState(false);
	// The dropdown stays mounted during its exit transition; a new key per opening
	// makes the uncontrolled editor pick up the current text again.
	const [editorKey, setEditorKey] = useState(0);

	const handleOpenedChange = useCallback(
		(opened: boolean) => {
			if (opened) {
				setEditorKey((key) => key + 1);
			} else {
				flush();
			}
			setIsOpened(opened);
		},
		[flush],
	);

	const handleToggle = useCallback(() => {
		handleOpenedChange(!isOpened);
	}, [handleOpenedChange, isOpened]);

	const handleClear = useCallback(() => {
		applyNow("");
		setIsOpened(false);
	}, [applyNow]);

	const handleInputKeyDown = useCallback(
		(e: KeyboardEvent) => {
			if (e.key === "Enter" && !e.nativeEvent.isComposing) {
				handleOpenedChange(false);
			}
		},
		[handleOpenedChange],
	);

	return {
		isActive: excludeTerms.length > 0,
		excludeText,
		pillText: excludeText.trim(),
		isPillCompact: userDeviceType === "small",
		isOpened,
		editorKey,
		handleOpenedChange,
		handleToggle,
		handleClear,
		handleTextChange: schedule,
		handleInputKeyDown,
	};
}
