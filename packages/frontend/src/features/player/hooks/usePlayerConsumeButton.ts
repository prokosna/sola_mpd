import { toggleConsumeActionAtom } from "../states/actions/toggleConsumeActionAtom";
import { playerStatusIsConsumeAtom } from "../states/atoms/playerStatusAtom";
import { usePlayerToggleButton } from "./usePlayerToggleButton";

export function usePlayerConsumeButton() {
	return usePlayerToggleButton(
		playerStatusIsConsumeAtom,
		toggleConsumeActionAtom,
		"Consume enabled",
		"Consume disabled",
	);
}
