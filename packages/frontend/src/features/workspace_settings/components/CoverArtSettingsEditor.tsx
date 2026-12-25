import { Button, Group, Stack, Switch, Text, TextInput } from "@mantine/core";

import { useCoverArtSettingsEditor } from "../hooks/useCoverArtSettingsEditor";

export function CoverArtSettingsEditor() {
	const {
		isDisabled,
		isEnabled,
		contact,
		error,
		onEnabledChange,
		onContactChange,
		onContactSubmit,
	} = useCoverArtSettingsEditor();

	return (
		<Stack gap={12}>
			<Switch
				label="Fetch missing covers from the web"
				checked={isEnabled}
				disabled={isDisabled}
				onChange={(event) => onEnabledChange(event.currentTarget.checked)}
			/>
			<form onSubmit={onContactSubmit} noValidate>
				<Group align="flex-end" gap={8}>
					<TextInput
						label="MusicBrainz contact"
						placeholder="URL or e-mail address"
						flex={1}
						value={contact}
						disabled={isDisabled}
						onChange={(event) => onContactChange(event.currentTarget.value)}
					/>
					<Button type="submit" variant="outline" disabled={isDisabled}>
						Save
					</Button>
				</Group>
				{error !== undefined && (
					<Text size="xs" c="red" role="alert" mt={4}>
						{error}
					</Text>
				)}
			</form>
			<Text size="sm" c="dimmed">
				Covers come from the Cover Art Archive (Internet Archive). Without a
				contact, only albums tagged with MusicBrainz IDs are found. With one,
				artist and album names are also sent to MusicBrainz, together with the
				contact. Everyone who can open this app sees the contact.
			</Text>
		</Stack>
	);
}
