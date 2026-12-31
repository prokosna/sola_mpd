import { IconPlayerSkipForward } from "@tabler/icons-react";
import { usePlayerNextButton } from "../hooks/usePlayerNextButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonNext() {
	const buttonProps = usePlayerNextButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={<IconPlayerSkipForward size={"24"} />}
		/>
	);
}
