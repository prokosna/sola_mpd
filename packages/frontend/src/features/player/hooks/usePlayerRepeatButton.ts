import { toggleRepeatActionAtom } from "../states/actions/toggleRepeatActionAtom";
import { playerStatusIsRepeatAtom } from "../states/atoms/playerStatusAtom";
import { usePlayerToggleButton } from "./usePlayerToggleButton";

export function usePlayerRepeatButton() {
	return usePlayerToggleButton(
		playerStatusIsRepeatAtom,
		toggleRepeatActionAtom,
		"Repeat enabled",
		"Repeat disabled",
	);
}
