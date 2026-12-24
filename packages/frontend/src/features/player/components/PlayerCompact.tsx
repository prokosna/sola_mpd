import { Group, Stack } from "@mantine/core";
import { PlayerControlsCompact } from "./PlayerControlsCompact";
import { PlayerCoverArt } from "./PlayerCoverArt";
import { PlayerDurationCompact } from "./PlayerDurationCompact";
import { PlayerObserver } from "./PlayerObserver";
import { PlayerSeekBar } from "./PlayerSeekBar";
import { PlayerSongInformationCompact } from "./PlayerSongInformationCompact";

export function PlayerCompact() {
	return (
		<>
			<Stack w="100vw" h="100%">
				<PlayerSeekBar />
				<PlayerDurationCompact />
				<Group w="100%" h="100%" px={12} pt={6} pos="absolute">
					<Stack w="100%" gap={2}>
						{/* Inset clears the elapsed and total labels overlaid at both corners. */}
						<Group w="100%" px={44} justify={"center"} gap="xs" wrap="nowrap">
							<PlayerCoverArt size={44} />
							<PlayerSongInformationCompact />
						</Group>
						<Group w="100%" justify={"center"} gap={0}>
							<PlayerControlsCompact />
						</Group>
					</Stack>
				</Group>
			</Stack>
			<PlayerObserver />
		</>
	);
}
