import { previousActionAtom } from "../states/actions/previousActionAtom";
import { usePlayerSongActionButton } from "./usePlayerSongActionButton";

export function usePlayerPreviousButton() {
	return usePlayerSongActionButton(previousActionAtom, "Play previous");
}
