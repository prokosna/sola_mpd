import { useAtomValue } from "jotai";
import { useMemo } from "react";

import { formatCompactSongInformationLines } from "../functions/playerInformation";
import { currentSongAtom } from "../states/atoms/currentSongAtom";

export function useCurrentSongCompactInformationLines() {
	const song = useAtomValue(currentSongAtom);
	return useMemo(() => formatCompactSongInformationLines(song), [song]);
}
