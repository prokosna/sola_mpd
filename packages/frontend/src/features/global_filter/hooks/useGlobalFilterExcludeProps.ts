import { useAtomValue, useSetAtom } from "jotai";
import {
	type KeyboardEvent,
	type MouseEvent,
	useCallback,
	useState,
} from "react";

import { useUserDeviceType } from "../../user_device";
import { setGlobalFilterExcludeTextActionAtom } from "../states/actions/setGlobalFilterExcludeTextActionAtom";
import {
	globalFilterAtom,
	globalFilterExcludeTextAtom,
} from "../states/atoms/globalFilterAtom";
import { useDebouncedApply } from "./useDebouncedApply";

export function useGlobalFilterExcludeProps() {
	const excludeText = useAtomValue(globalFilterExcludeTextAtom);
	const { excludeTerms } = useAtomValue(globalFilterAtom);
	const setExcludeText = useSetAtom(setGlobalFilterExcludeTextActionAtom);
	const { schedule, flush, applyNow } = useDebouncedApply(setExcludeText);
	const userDeviceType = useUserDeviceType();

	const [isOpened, setIsOpened] = useState(false);

	const handleOpenedChange = useCallback(
		(opened: boolean) => {
			if (!opened) {
				flush();
			}
			setIsOpened(opened);
		},
		[flush],
	);

	const handleToggle = useCallback(() => {
		handleOpenedChange(!isOpened);
	}, [handleOpenedChange, isOpened]);

	const handleClear = useCallback(
		(e: MouseEvent) => {
			e.stopPropagation();
			applyNow("");
		},
		[applyNow],
	);

	const handleInputKeyDown = useCallback(
		(e: KeyboardEvent) => {
			if (e.key === "Enter") {
				handleOpenedChange(false);
			}
		},
		[handleOpenedChange],
	);

	return {
		isActive: excludeTerms.length > 0,
		excludeText,
		pillText: excludeText.trim(),
		pillMaxWidth: userDeviceType === "small" ? 90 : 200,
		isOpened,
		handleOpenedChange,
		handleToggle,
		handleClear,
		handleTextChange: schedule,
		handleInputKeyDown,
	};
}
