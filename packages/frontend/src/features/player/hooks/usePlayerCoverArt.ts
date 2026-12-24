import { isStreamUri } from "@sola_mpd/shared/src/functions/stream.js";
import { useAtomValue } from "jotai";

import { currentSongAtom } from "../states/atoms/currentSongAtom";
import { currentSongCoverArtUrlAtom } from "../states/atoms/currentSongCoverArtUrlAtom";

export function usePlayerCoverArt() {
	const song = useAtomValue(currentSongAtom);
	const url = useAtomValue(currentSongCoverArtUrlAtom);

	return { url, isStream: song !== undefined && isStreamUri(song.path) };
}
