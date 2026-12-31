import { IconPlayerStop } from "@tabler/icons-react";
import { usePlayerStopButton } from "../hooks/usePlayerStopButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonStop() {
	const buttonProps = usePlayerStopButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={<IconPlayerStop size={"24"} />}
		/>
	);
}
