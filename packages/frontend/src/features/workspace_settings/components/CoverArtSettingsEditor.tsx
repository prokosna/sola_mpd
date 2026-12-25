import { Stack, Switch, Text } from "@mantine/core";

import { useCoverArtSettingsEditor } from "../hooks/useCoverArtSettingsEditor";

export function CoverArtSettingsEditor() {
	const { isDisabled, isEnabled, onEnabledChange } =
		useCoverArtSettingsEditor();

	return (
		<Stack gap={12}>
			<Switch
				label="Fetch missing covers from the web"
				checked={isEnabled}
				disabled={isDisabled}
				onChange={(event) => onEnabledChange(event.currentTarget.checked)}
			/>
			<Text size="sm" c="dimmed">
				Missing covers come from the Cover Art Archive (Internet Archive). Album
				IDs from your tags are sent there. For albums without one, or when it
				finds nothing, the artist and album names are sent to MusicBrainz.
			</Text>
		</Stack>
	);
}
