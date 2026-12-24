import { Box, Group, Stack } from "@mantine/core";
import { useIsCompactMode } from "../../user_device";

import { PlayerCompact } from "./PlayerCompact";
import { PlayerControls } from "./PlayerControls";
import { PlayerCoverArt } from "./PlayerCoverArt";
import { PlayerDuration } from "./PlayerDuration";
import { PlayerObserver } from "./PlayerObserver";
import { PlayerSeekBar } from "./PlayerSeekBar";
import { PlayerSongInformation } from "./PlayerSongInformation";

export function Player() {
	const isCompact = useIsCompactMode();

	if (isCompact) {
		return <PlayerCompact />;
	}

	return (
		<>
			<Stack w="100vw" h="100%">
				<PlayerSeekBar />
				<PlayerDuration />
				<Group w="100%" h="100%" px={12} pt={6} align="center" pos="absolute">
					<Group
						w="100%"
						gap={2}
						align="center"
						justify="space-between"
						wrap="nowrap"
					>
						<Group flex={1} miw="0" gap="sm" wrap="nowrap">
							<PlayerCoverArt size={72} />
							<Box flex={1} miw="0">
								<PlayerSongInformation />
							</Box>
						</Group>
						<Group justify="flex-end" gap={0} align="center">
							<PlayerControls />
						</Group>
					</Group>
				</Group>
			</Stack>
			<PlayerObserver />
		</>
	);
}
