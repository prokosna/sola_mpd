import { stopActionAtom } from "../states/actions/stopActionAtom";
import { usePlayerSongActionButton } from "./usePlayerSongActionButton";

export function usePlayerStopButton() {
	return usePlayerSongActionButton(stopActionAtom, "Stop");
}
