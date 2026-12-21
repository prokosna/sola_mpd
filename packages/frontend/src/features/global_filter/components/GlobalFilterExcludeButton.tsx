import { ActionIcon, Tooltip } from "@mantine/core";
import { IconFilterMinus } from "@tabler/icons-react";

type Props = {
	isOpened: boolean;
	onClick: () => void;
};

export function GlobalFilterExcludeButton(props: Props) {
	return (
		<Tooltip label="Exclude songs" disabled={props.isOpened}>
			<ActionIcon
				size="input-md"
				variant="default"
				aria-label="Exclude songs"
				aria-haspopup="dialog"
				aria-expanded={props.isOpened}
				onClick={props.onClick}
			>
				<IconFilterMinus />
			</ActionIcon>
		</Tooltip>
	);
}
