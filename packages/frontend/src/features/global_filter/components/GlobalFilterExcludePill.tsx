import { Box, Button, Tooltip } from "@mantine/core";
import { IconFilterMinus, IconX } from "@tabler/icons-react";

type Props = {
	text: string;
	isCompact: boolean;
	isOpened: boolean;
	onClick: () => void;
	onClear: () => void;
};

export function GlobalFilterExcludePill(props: Props) {
	return (
		<Button.Group>
			<Tooltip label={props.text} disabled={props.isOpened}>
				<Button
					size="md"
					variant="light"
					color="red"
					maw={240}
					px="sm"
					aria-label={props.isCompact ? props.text : undefined}
					aria-haspopup="dialog"
					aria-expanded={props.isOpened}
					leftSection={
						props.isCompact ? undefined : <IconFilterMinus size={16} />
					}
					styles={{
						inner: { minWidth: 0 },
						label: { minWidth: 0, overflow: "hidden" },
					}}
					onClick={props.onClick}
				>
					{props.isCompact ? (
						<IconFilterMinus size={16} />
					) : (
						<Box
							component="span"
							style={{
								display: "block",
								overflow: "hidden",
								textOverflow: "ellipsis",
								whiteSpace: "nowrap",
							}}
						>
							{props.text}
						</Box>
					)}
				</Button>
			</Tooltip>
			<Button
				size="md"
				variant="light"
				color="red"
				px="xs"
				aria-label="Clear excluded words"
				onClick={props.onClear}
			>
				<IconX size={16} />
			</Button>
		</Button.Group>
	);
}
