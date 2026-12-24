import { Button, Group, Modal, Stack, Text, TextInput } from "@mantine/core";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";

import { useRadioStationFormProps } from "../hooks/useRadioStationFormProps";

export type RadioStationFormModalProps = {
	station: RadioStation | undefined;
	onClose: () => void;
};

export function RadioStationFormModal(props: RadioStationFormModalProps) {
	const form = useRadioStationFormProps(props.station, props.onClose);

	return (
		<Modal
			centered
			opened
			onClose={props.onClose}
			title={props.station === undefined ? "Add station" : "Edit station"}
		>
			<form onSubmit={form.onSubmit} noValidate>
				<Stack gap="sm">
					<TextInput
						data-autofocus
						withAsterisk
						label="Name"
						value={form.name}
						onChange={(event) => form.onNameChange(event.currentTarget.value)}
					/>
					<TextInput
						withAsterisk
						type="url"
						label="URL"
						placeholder="http://example.com/stream"
						value={form.url}
						onChange={(event) => form.onUrlChange(event.currentTarget.value)}
					/>
					{form.errors.length === 0 ? null : (
						<Stack gap={2} role="alert">
							{form.errors.map((error) => (
								<Text key={error} size="sm" c="red">
									{error}
								</Text>
							))}
						</Stack>
					)}
					<Group justify="flex-end">
						<Button type="submit" loading={form.isSaving}>
							Save
						</Button>
						<Button variant="default" onClick={props.onClose}>
							Cancel
						</Button>
					</Group>
				</Stack>
			</form>
		</Modal>
	);
}
