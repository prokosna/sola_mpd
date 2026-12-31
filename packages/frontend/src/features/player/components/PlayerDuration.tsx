import { Group, Text } from "@mantine/core";
import { usePlayerDuration } from "../hooks/usePlayerDuration";

export function PlayerDuration() {
	const { elapsed, total } = usePlayerDuration();

	return (
		<Group pos="absolute" w="100%" justify="flex-end" p={6}>
			<Text size="md">
				{total === undefined ? elapsed : `${elapsed} / ${total}`}
			</Text>
		</Group>
	);
}
