import type { Atom, WritableAtom } from "jotai";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";

export function usePlayerToggleButton(
	statusAtom: Atom<boolean | undefined>,
	toggleActionAtom: WritableAtom<null, [], void>,
	enabledLabel: string,
	disabledLabel: string,
) {
	const isEnabled = useAtomValue(statusAtom) ?? false;
	const toggle = useSetAtom(toggleActionAtom);

	const onButtonClicked = useCallback(() => {
		toggle();
	}, [toggle]);

	return {
		isEnabled,
		label: isEnabled ? enabledLabel : disabledLabel,
		isDisabled: false,
		onButtonClicked,
		variant: "transparent",
	};
}
