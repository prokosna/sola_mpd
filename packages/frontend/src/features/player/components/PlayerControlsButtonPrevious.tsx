import { IconPlayerSkipBack } from "@tabler/icons-react";
import { usePlayerPreviousButton } from "../hooks/usePlayerPreviousButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonPrevious() {
	const buttonProps = usePlayerPreviousButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={<IconPlayerSkipBack size={"24"} />}
		/>
	);
}
