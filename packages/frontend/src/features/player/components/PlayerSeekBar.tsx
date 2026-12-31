import { Slider } from "@mantine/core";
import { displayDuration } from "@sola_mpd/shared/src/utils/stringUtils.js";
import { usePlayerSeekBar } from "../hooks/usePlayerSeekBar";

export function PlayerSeekBar() {
	const { seekable, slider, labelElapsed } = usePlayerSeekBar();

	return (
		<Slider
			w="100%"
			mt={-4}
			min={0}
			max={100}
			thumbSize={0}
			thumbLabel="Seek"
			disabled={!seekable}
			value={slider.value}
			label={displayDuration(labelElapsed ?? 0)}
			onChange={slider.onChange}
			onChangeEnd={slider.onChangeEnd}
			styles={{
				// Lift above sibling absolute groups (PlayerDuration / controls)
				// that would otherwise intercept clicks below the visible bar.
				root: { zIndex: 1 },
			}}
		/>
	);
}
