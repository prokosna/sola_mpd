import { toggleRandomActionAtom } from "../states/actions/toggleRandomActionAtom";
import { playerStatusIsRandomAtom } from "../states/atoms/playerStatusAtom";
import { usePlayerToggleButton } from "./usePlayerToggleButton";

export function usePlayerRandomButton() {
	return usePlayerToggleButton(
		playerStatusIsRandomAtom,
		toggleRandomActionAtom,
		"Random enabled",
		"Random disabled",
	);
}
