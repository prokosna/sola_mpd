import { IconEraser, IconEraserOff } from "@tabler/icons-react";
import { usePlayerConsumeButton } from "../hooks/usePlayerConsumeButton";
import { PlayerControlsButton } from "./PlayerControlsButton";

export function PlayerControlsButtonConsume() {
	const { isEnabled, ...buttonProps } = usePlayerConsumeButton();

	return (
		<PlayerControlsButton
			{...buttonProps}
			icon={isEnabled ? <IconEraser size="24" /> : <IconEraserOff size="24" />}
		/>
	);
}
