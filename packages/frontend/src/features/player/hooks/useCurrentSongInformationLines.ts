import { useAtomValue } from "jotai";
import { useMemo } from "react";

import { radioStationsAtom } from "../../radio_stations";
import { formatSongInformationLines } from "../functions/playerInformation";
import { currentSongAtom } from "../states/atoms/currentSongAtom";

export function useCurrentSongInformationLines() {
	const song = useAtomValue(currentSongAtom);
	const stations = useAtomValue(radioStationsAtom);
	return useMemo(
		() => formatSongInformationLines(song, stations),
		[song, stations],
	);
}
