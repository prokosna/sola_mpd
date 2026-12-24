import { useAtomValue } from "jotai";
import { useMemo } from "react";

import { radioStationsAtom } from "../../radio_stations";
import { formatCompactSongInformationLines } from "../functions/playerInformation";
import { currentSongAtom } from "../states/atoms/currentSongAtom";

export function useCurrentSongCompactInformationLines() {
	const song = useAtomValue(currentSongAtom);
	const stations = useAtomValue(radioStationsAtom);
	return useMemo(
		() => formatCompactSongInformationLines(song, stations),
		[song, stations],
	);
}
