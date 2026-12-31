import { Group, Text } from "@mantine/core";
import { usePlayerDuration } from "../hooks/usePlayerDuration";

export function PlayerDurationCompact() {
	const { elapsed, total } = usePlayerDuration();

	return (
		<Group pos="absolute" w="100%" justify="space-between" p={6}>
			<Text size="md">{elapsed}</Text>
			{total === undefined ? null : <Text size="md">{total}</Text>}
		</Group>
	);
}
