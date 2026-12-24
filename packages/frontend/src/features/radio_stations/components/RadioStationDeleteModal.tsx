import { Button, Group, Modal, Stack, Text } from "@mantine/core";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";

export type RadioStationDeleteModalProps = {
	station: RadioStation;
	onConfirm: () => Promise<void>;
	onCancel: () => void;
};

export function RadioStationDeleteModal(props: RadioStationDeleteModalProps) {
	return (
		<Modal centered opened onClose={props.onCancel} title="Delete station">
			<Stack gap="md">
				<Text style={{ overflowWrap: "anywhere" }}>
					Delete "{props.station.name}"?
				</Text>
				<Group justify="flex-end">
					<Button color="red" onClick={props.onConfirm}>
						Delete
					</Button>
					<Button variant="default" onClick={props.onCancel}>
						Cancel
					</Button>
				</Group>
			</Stack>
		</Modal>
	);
}
