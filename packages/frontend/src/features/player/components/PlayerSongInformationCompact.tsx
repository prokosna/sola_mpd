import { Group, Stack, Text } from "@mantine/core";
import { useCurrentSongCompactInformationLines } from "../hooks/useCurrentSongCompactInformationLines";
import { useCurrentSongFormat } from "../hooks/useCurrentSongFormat";
import { PlayerSongInformationTag } from "./PlayerSongInformationTag";

export function PlayerSongInformationCompact() {
	const { top, bottom } = useCurrentSongCompactInformationLines();
	const { formatString } = useCurrentSongFormat();

	return (
		<Stack gap={0} maw="80%" justify="center">
			<Group wrap="nowrap" justify="center">
				<Text
					ta="center"
					style={{
						whiteSpace: "nowrap",
						overflow: "hidden",
						textOverflow: "ellipsis",
					}}
				>
					{top}
				</Text>
				{formatString === "" ? null : (
					<Group miw={50} align="center">
						<PlayerSongInformationTag />
					</Group>
				)}
			</Group>
			<Text
				ta="center"
				style={{
					whiteSpace: "nowrap",
					overflow: "hidden",
					textOverflow: "ellipsis",
				}}
			>
				{bottom}
			</Text>
		</Stack>
	);
}
