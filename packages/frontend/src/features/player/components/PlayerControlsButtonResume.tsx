import { IconPlayerPause, IconPlayerPlay } from "@tabler/icons-react";
import { usePlayerResumeButton } from "../hooks/usePlayerResumeButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonResume() {
	const { isPlaying, ...buttonProps } = usePlayerResumeButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={
				isPlaying ? (
					<IconPlayerPause size={"24"} />
				) : (
					<IconPlayerPlay size={"24"} />
				)
			}
		/>
	);
}
