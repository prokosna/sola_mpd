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
import { useSetAtom } from "jotai";
import { useCallback, useState } from "react";
import { registerPluginActionAtom } from "../states/actions/registerPluginActionAtom";

export type PluginAddModalRegisterProps = {
	pluginToAdd: Plugin;
	handleModalClosed: () => void;
};

export function PluginAddModalRegister(props: PluginAddModalRegisterProps) {
	const { pluginToAdd, handleModalClosed } = props;

	const registerPlugin = useSetAtom(registerPluginActionAtom);

	const [parameterValues, setParameterValues] = useState<Map<string, string>>(
		new Map(),
	);
	const [errorMessage, setErrorMessage] = useState("");

	const handlePluginRegistered = useCallback(async () => {
		const result = await registerPlugin({
			pluginToAdd,
			parameterValues,
		});
		if (!result.success) {
			if (result.errorMessage !== undefined) {
				setErrorMessage(result.errorMessage);
			}
			return;
		}

		setErrorMessage("");
		handleModalClosed();
	}, [parameterValues, pluginToAdd, registerPlugin, handleModalClosed]);

	return (
		<form
			onSubmit={(e) => {
				e.preventDefault();
				void handlePluginRegistered();
			}}
		>
			<Stack gap={2}>
				<Title size="h2">
					{pluginToAdd.info?.name} {pluginToAdd.info?.version}
				</Title>
				<Text>{pluginToAdd.info?.description}</Text>
				<Divider my={4} />
				{(pluginToAdd.info?.requiredPluginParameters || []).map((key) => (
					<TextInput
						key={key}
						label={key}
						value={parameterValues.get(key) || ""}
						onChange={(e) => {
							const newValues = new Map(parameterValues);
							newValues.set(key, e.target.value);
							setParameterValues(newValues);
							if (errorMessage !== "") {
								setErrorMessage("");
							}
						}}
					/>
				))}
				{errorMessage !== "" && <Text c="red">{errorMessage}</Text>}
				<Group justify="flex-end">
					<Button type="submit">Add</Button>
				</Group>
			</Stack>
		</form>
	);
}
