import { Group, Text } from "@mantine/core";
import { useAtomValue } from "jotai";
import { formatPlayerDurationLabels } from "../functions/playerDisplay";
import {
	playerStatusDurationAtom,
	playerStatusElapsedAtom,
} from "../states/atoms/playerStatusAtom";

export function PlayerDuration() {
	const playerStatusElapsed = useAtomValue(playerStatusElapsedAtom);
	const playerStatusDuration = useAtomValue(playerStatusDurationAtom);

	const { elapsed, total } = formatPlayerDurationLabels(
		playerStatusElapsed,
		playerStatusDuration,
	);

	return (
		<Group pos="absolute" w="100%" justify="flex-end" p={6}>
			<Text size="md">
				{total === undefined ? elapsed : `${elapsed} / ${total}`}
			</Text>
		</Group>
	);
}
