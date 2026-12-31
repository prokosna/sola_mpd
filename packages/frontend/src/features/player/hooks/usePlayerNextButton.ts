import { nextActionAtom } from "../states/actions/nextActionAtom";
import { usePlayerSongActionButton } from "./usePlayerSongActionButton";

export function usePlayerNextButton() {
	return usePlayerSongActionButton(nextActionAtom, "Play next");
}
