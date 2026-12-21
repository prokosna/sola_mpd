import { ActionIcon, Tooltip } from "@mantine/core";
import { IconFilterMinus } from "@tabler/icons-react";

type Props = {
	isTooltipDisabled: boolean;
	onClick: () => void;
};

export function GlobalFilterExcludeButton(props: Props) {
	return (
		<Tooltip label="Exclude songs" disabled={props.isTooltipDisabled}>
			<ActionIcon
				size="input-md"
				variant="default"
				aria-label="Exclude songs"
				onClick={props.onClick}
			>
				<IconFilterMinus />
			</ActionIcon>
		</Tooltip>
	);
}
