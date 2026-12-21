import { useAtomValue, useSetAtom } from "jotai";
import { useCallback, useRef, useState } from "react";

import { setGlobalFilterIncludeTextActionAtom } from "../states/actions/setGlobalFilterIncludeTextActionAtom";
import { globalFilterIncludeTextAtom } from "../states/atoms/globalFilterAtom";
import { useDebouncedApply } from "./useDebouncedApply";

export function useGlobalFilterIncludeInputProps() {
	const initialText = useAtomValue(globalFilterIncludeTextAtom);
	const setIncludeText = useSetAtom(setGlobalFilterIncludeTextActionAtom);
	const { schedule, applyNow } = useDebouncedApply(setIncludeText);

	const inputRef = useRef<HTMLInputElement>(null);
	const [hasText, setHasText] = useState(initialText !== "");

	const handleChange = useCallback(
		(text: string) => {
			setHasText(text !== "");
			schedule(text);
		},
		[schedule],
	);

	const handleClear = useCallback(() => {
		if (inputRef.current != null) {
			inputRef.current.value = "";
			inputRef.current.focus();
		}
		setHasText(false);
		applyNow("");
	}, [applyNow]);

	return { inputRef, initialText, hasText, handleChange, handleClear };
}
