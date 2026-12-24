import {
	ActionIcon,
	Box,
	Group,
	Menu,
	Paper,
	Text,
	Tooltip,
} from "@mantine/core";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import {
	IconArrowDown,
	IconArrowUp,
	IconDots,
	IconEdit,
	IconPlayerPlay,
	IconPlaylistAdd,
	IconTrash,
} from "@tabler/icons-react";

export type RadioStationRowProps = {
	station: RadioStation;
	index: number;
	count: number;
	onPlay: (station: RadioStation) => void;
	onAddToQueue: (station: RadioStation) => void;
	onEdit: (station: RadioStation) => void;
	onDelete: (station: RadioStation) => void;
	onMove: (station: RadioStation, toIndex: number) => void;
};

export function RadioStationRow(props: RadioStationRowProps) {
	const { station, index, count } = props;

	return (
		<Paper withBorder px="sm" py="xs">
			<Group wrap="nowrap" gap="xs">
				<Box
					flex={1}
					miw={0}
					style={{ userSelect: "none" }}
					onDoubleClick={() => props.onPlay(station)}
				>
					<Text truncate>{station.name}</Text>
					<Text truncate size="sm" c="dimmed">
						{station.url}
					</Text>
				</Box>
				<Tooltip label="Play">
					<ActionIcon
						variant="subtle"
						aria-label={`Play ${station.name}`}
						onClick={() => props.onPlay(station)}
					>
						<IconPlayerPlay size={20} />
					</ActionIcon>
				</Tooltip>
				<Tooltip label="Add to queue">
					<ActionIcon
						variant="subtle"
						aria-label={`Add ${station.name} to queue`}
						onClick={() => props.onAddToQueue(station)}
					>
						<IconPlaylistAdd size={20} />
					</ActionIcon>
				</Tooltip>
				<Menu position="bottom-end" withinPortal>
					<Menu.Target>
						<ActionIcon
							variant="subtle"
							aria-label={`More actions for ${station.name}`}
						>
							<IconDots size={20} />
						</ActionIcon>
					</Menu.Target>
					<Menu.Dropdown>
						<Menu.Item
							leftSection={<IconEdit size={16} />}
							onClick={() => props.onEdit(station)}
						>
							Edit
						</Menu.Item>
						<Menu.Item
							leftSection={<IconArrowUp size={16} />}
							disabled={index === 0}
							onClick={() => props.onMove(station, index - 1)}
						>
							Move up
						</Menu.Item>
						<Menu.Item
							leftSection={<IconArrowDown size={16} />}
							disabled={index === count - 1}
							onClick={() => props.onMove(station, index + 1)}
						>
							Move down
						</Menu.Item>
						<Menu.Item
							color="red"
							leftSection={<IconTrash size={16} />}
							onClick={() => props.onDelete(station)}
						>
							Delete
						</Menu.Item>
					</Menu.Dropdown>
				</Menu>
			</Group>
		</Paper>
	);
}
