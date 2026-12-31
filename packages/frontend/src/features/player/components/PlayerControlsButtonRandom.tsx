import { IconArrowsRight, IconArrowsShuffle } from "@tabler/icons-react";
import { usePlayerRandomButton } from "../hooks/usePlayerRandomButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonRandom() {
	const { isEnabled, ...buttonProps } = usePlayerRandomButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={
				isEnabled ? (
					<IconArrowsShuffle size="24" />
				) : (
					<IconArrowsRight size="24" />
				)
			}
		/>
	);
}
