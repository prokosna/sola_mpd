import { useAtomValue, useSetAtom } from "jotai";
import { useIsCompactMode } from "../../user_device";
import { setVolumeActionAtom } from "../states/actions/setVolumeActionAtom";
import { playerVolumeAtom } from "../states/atoms/playerVolumeAtom";
import { usePlayerVolumeSlider } from "./usePlayerVolumeSlider";

export function usePlayerVolumeControl() {
	const playerVolume = useAtomValue(playerVolumeAtom);
	const setVolume = useSetAtom(setVolumeActionAtom);
	const isCompact = useIsCompactMode();

	const volume = playerVolume?.volume !== undefined ? playerVolume.volume : -1;
	const slider = usePlayerVolumeSlider(volume, setVolume);

	return { isCompact, volume, slider };
}
