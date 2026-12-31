import { useAtomValue, useSetAtom } from "jotai";
import {
	getElapsedFromPercentage,
	getElapsedTimePercentage,
	isSeekable,
} from "../functions/playerDisplay";
import { seekActionAtom } from "../states/actions/seekActionAtom";
import {
	playerStatusDurationAtom,
	playerStatusElapsedAtom,
	playerStatusReceivedAtAtom,
} from "../states/atoms/playerStatusAtom";
import { usePlayerSeekBarSlider } from "./usePlayerSeekBarSlider";

export function usePlayerSeekBar() {
	const playerStatusElapsed = useAtomValue(playerStatusElapsedAtom);
	const playerStatusDuration = useAtomValue(playerStatusDurationAtom);
	const playerStatusReceivedAt = useAtomValue(playerStatusReceivedAtAtom);
	const seek = useSetAtom(seekActionAtom);

	const seekable = isSeekable(playerStatusDuration);
	const slider = usePlayerSeekBarSlider(
		getElapsedTimePercentage(playerStatusElapsed, playerStatusDuration),
		playerStatusReceivedAt,
		seekable,
		seek,
	);
	const labelElapsed =
		slider.draftPercentage !== undefined
			? getElapsedFromPercentage(slider.draftPercentage, playerStatusDuration)
			: playerStatusElapsed;

	return { seekable, slider, labelElapsed };
}
