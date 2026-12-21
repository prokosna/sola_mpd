import { ActionIcon, Badge, Tooltip } from "@mantine/core";
import { IconFilterMinus, IconX } from "@tabler/icons-react";
import type { MouseEvent } from "react";

type Props = {
	text: string;
	maxWidth: number;
	onClick: () => void;
	onClear: (e: MouseEvent) => void;
};

export function GlobalFilterExcludePill(props: Props) {
	return (
		<Tooltip label={props.text}>
			<Badge
				h={42}
				size="lg"
				radius="sm"
				variant="light"
				color="red"
				role="button"
				tabIndex={0}
				maw={props.maxWidth + 60}
				style={{ cursor: "pointer", textTransform: "none" }}
				leftSection={<IconFilterMinus size={16} />}
				rightSection={
					<ActionIcon
						size="sm"
						variant="transparent"
						color="red"
						aria-label="Clear excluded words"
						onClick={props.onClear}
					>
						<IconX size={14} />
					</ActionIcon>
				}
				onClick={props.onClick}
				onKeyDown={(e) => {
					if (
						e.target === e.currentTarget &&
						(e.key === "Enter" || e.key === " ")
					) {
						e.preventDefault();
						props.onClick();
					}
				}}
			>
				{props.text}
			</Badge>
		</Tooltip>
	);
}
