import type { WritableAtom } from "jotai";
import { useAtomValue, useSetAtom } from "jotai";
import { useCallback } from "react";
import { currentSongAtom } from "../states/atoms/currentSongAtom";

export function usePlayerSongActionButton(
	actionAtom: WritableAtom<null, [], void>,
	label: string,
) {
	const currentSong = useAtomValue(currentSongAtom);
	const execute = useSetAtom(actionAtom);

	const onButtonClicked = useCallback(() => {
		execute();
	}, [execute]);

	return {
		label,
		isDisabled: currentSong === undefined,
		onButtonClicked,
		variant: "transparent",
	};
}
