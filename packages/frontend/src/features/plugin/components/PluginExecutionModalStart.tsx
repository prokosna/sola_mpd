import {
	Button,
	Divider,
	Group,
	Stack,
	Text,
	TextInput,
	Title,
} from "@mantine/core";
import type { Plugin } from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import type { Song } from "@sola_mpd/shared/src/models/song_pb.js";
import { usePluginExecutionModalStartProps } from "../hooks/usePluginExecutionModalStartProps";

type PluginExecutionModalStartProps = {
	plugin: Plugin;
	songs: Song[];
};

export function PluginExecutionModalStart(
	props: PluginExecutionModalStartProps,
) {
	const { plugin, songs } = props;

	const {
		isPreviousPluginStillRunning,
		parameterValues,
		errorMessage,
		onParameterChanged,
		onExecuted,
		onCanceled,
	} = usePluginExecutionModalStartProps(plugin, songs);

	if (plugin.info === undefined) {
		return <Text>Invalid plugin: No information</Text>;
	}

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				if (!isPreviousPluginStillRunning) {
					onExecuted();
				}
			}}
		>
			<Stack gap={2}>
				<Title size="h2">{plugin.info.contextMenuTitle}</Title>

				{isPreviousPluginStillRunning ? (
					<Text c={"red"}>{"Previous plugin execution is still running."}</Text>
				) : (
					<>
						<Divider my={3} />
						{plugin.info.requiredRequestParameters.map((key) => (
							<TextInput
								key={key}
								label={key}
								value={parameterValues.get(key) || ""}
								onChange={(e) => onParameterChanged(key, e.target.value)}
							/>
						))}
						{errorMessage !== "" && <Text c="red">{errorMessage}</Text>}
					</>
				)}

				<Group justify="flex-end">
					<Button type="submit" loading={isPreviousPluginStillRunning}>
						Execute
					</Button>
					<Button type="button" color="gray" onClick={onCanceled}>
						Cancel
					</Button>
				</Group>
			</Stack>
		</form>
	);
}
