import { IconRepeat, IconRepeatOff } from "@tabler/icons-react";
import { usePlayerRepeatButton } from "../hooks/usePlayerRepeatButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonRepeat() {
	const { isEnabled, ...buttonProps } = usePlayerRepeatButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={
				isEnabled ? <IconRepeat size={"24"} /> : <IconRepeatOff size={"24"} />
			}
		/>
	);
}
