import {
	ActionIcon,
	Box,
	Slider,
	Tooltip,
	useMantineTheme,
} from "@mantine/core";
import { IconVolumeOff } from "@tabler/icons-react";
import { usePlayerVolumeControl } from "../hooks/usePlayerVolumeControl";

export function PlayerControlsButtonVolume() {
	const { isCompact, volume, slider } = usePlayerVolumeControl();

	const theme = useMantineTheme();

	return (
		<>
			{volume < 0 ? (
				<Tooltip
					label={"Volume disabled"}
					position={isCompact ? "top" : "left-start"}
				>
					<ActionIcon
						disabled={true}
						variant="transparent"
						aria-label="Volume"
						m={2}
					>
						<IconVolumeOff size={"24"} />
					</ActionIcon>
				</Tooltip>
			) : (
				<Box w={90} m={2}>
					<Slider
						color={theme.primaryColor}
						thumbLabel="Volume"
						value={slider.value}
						min={0}
						max={100}
						onChange={slider.onChange}
						onChangeEnd={slider.onChangeEnd}
					/>
				</Box>
			)}
		</>
	);
}
