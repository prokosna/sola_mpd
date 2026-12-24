import { Group, Text } from "@mantine/core";
import { useAtomValue } from "jotai";
import { formatPlayerDurationLabels } from "../functions/playerDisplay";
import {
	playerStatusDurationAtom,
	playerStatusElapsedAtom,
} from "../states/atoms/playerStatusAtom";

export function PlayerDurationCompact() {
	const playerStatusElapsed = useAtomValue(playerStatusElapsedAtom);
	const playerStatusDuration = useAtomValue(playerStatusDurationAtom);

	const { elapsed, total } = formatPlayerDurationLabels(
		playerStatusElapsed,
		playerStatusDuration,
	);

	return (
		<Group pos="absolute" w="100%" justify="space-between" p={6}>
			<Text size="md">{elapsed}</Text>
			{total === undefined ? null : <Text size="md">{total}</Text>}
		</Group>
	);
}
