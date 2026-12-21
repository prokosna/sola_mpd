import { Text } from "@mantine/core";
import type { JSX } from "react";

export type SongTableCountOverlayProps = {
	text: string | undefined;
};

// Keeps the label above the horizontal scrollbar of the grid.
const SCROLLBAR_CLEARANCE = 20;

export function SongTableCountOverlay(
	props: SongTableCountOverlayProps,
): JSX.Element | null {
	if (props.text === undefined) {
		return null;
	}
	return (
		<Text
			size="xs"
			c="dimmed"
			px="xs"
			py={2}
			bg="var(--mantine-color-body)"
			style={{
				position: "absolute",
				right: SCROLLBAR_CLEARANCE,
				bottom: SCROLLBAR_CLEARANCE,
				pointerEvents: "none",
				borderRadius: "var(--mantine-radius-sm)",
				opacity: 0.9,
				zIndex: 1,
			}}
		>
			{props.text}
		</Text>
	);
}
