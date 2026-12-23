import { Anchor, Group, Stack, Text, Title } from "@mantine/core";
import {
	APP_RELEASE_NOTES_URL,
	APP_REPOSITORY_URL,
	APP_VERSION,
} from "../../../const/app";

export function About() {
	return (
		<Stack gap={16}>
			<Title order={1} size="lg">
				About
			</Title>
			<Stack gap={4}>
				<Text fw={700}>Sola MPD</Text>
				<Text size="sm">Version {APP_VERSION}</Text>
			</Stack>
			<Group gap="md">
				<Anchor
					href={APP_RELEASE_NOTES_URL}
					target="_blank"
					rel="noopener noreferrer"
					size="sm"
				>
					Release notes
				</Anchor>
				<Anchor
					href={APP_REPOSITORY_URL}
					target="_blank"
					rel="noopener noreferrer"
					size="sm"
				>
					GitHub
				</Anchor>
			</Group>
		</Stack>
	);
}
