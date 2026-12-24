import { Button, Group, Stack, Text, Title } from "@mantine/core";
import { IconPlus } from "@tabler/icons-react";

import { FullWidthSkeleton } from "../../loading";
import { useRadioProps } from "../hooks/useRadioProps";
import { RadioStationDeleteModal } from "./RadioStationDeleteModal";
import { RadioStationFormModal } from "./RadioStationFormModal";
import { RadioStationRow } from "./RadioStationRow";

export function Radio() {
	const props = useRadioProps();
	const { stations, formTarget, deleteTarget } = props;

	if (stations === undefined) {
		return <FullWidthSkeleton />;
	}

	return (
		// Without the containment, a long untruncated URL widens the whole page.
		<Stack p="md" gap="sm" maw={900} style={{ contain: "inline-size" }}>
			<Group justify="space-between" wrap="nowrap">
				<Title order={1} size="lg">
					Radio
				</Title>
				<Button
					size="sm"
					leftSection={<IconPlus size={16} />}
					onClick={props.onAdd}
				>
					Add station
				</Button>
			</Group>
			{stations.length === 0 ? (
				<Text c="dimmed">
					No radio stations yet. Use Add station and enter a name and the http
					or https URL of a stream or playlist.
				</Text>
			) : (
				stations.map((station, index) => (
					<RadioStationRow
						key={station.id}
						station={station}
						index={index}
						count={stations.length}
						onPlay={props.onPlay}
						onAddToQueue={props.onAddToQueue}
						onEdit={props.onEdit}
						onDelete={props.onDelete}
						onMove={props.onMove}
					/>
				))
			)}
			{formTarget === undefined ? null : (
				<RadioStationFormModal
					station={formTarget.station}
					onClose={props.onFormClose}
				/>
			)}
			{deleteTarget === undefined ? null : (
				<RadioStationDeleteModal
					station={deleteTarget}
					onConfirm={props.onDeleteConfirm}
					onCancel={props.onDeleteCancel}
				/>
			)}
		</Stack>
	);
}
