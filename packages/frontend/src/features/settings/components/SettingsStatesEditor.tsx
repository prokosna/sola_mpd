import type { Message } from "@bufbuild/protobuf";
import type { GenMessage } from "@bufbuild/protobuf/codegenv2";
import { Button, Group, Modal, Stack, Text, Textarea } from "@mantine/core";

import { useSettingsStatesEditor } from "../hooks/useSettingsStatesEditor";

export type SettingsStatesEditorProps<T extends Message> = {
	schema: GenMessage<T>;
	state: T;
	onSave: (state: T) => Promise<boolean>;
	isOpen: boolean;
	onClose: () => void;
};

export function SettingsStatesEditor<T extends Message>(
	props: SettingsStatesEditorProps<T>,
) {
	const { isOpen } = props;
	const {
		stateJsonText,
		errorMessage,
		canSave,
		handleInput,
		handleClose,
		handleSave,
	} = useSettingsStatesEditor(props);

	return (
		<Modal opened={isOpen} onClose={handleClose} title="Edit JSON">
			<Stack>
				<Text c="red" size="sm">
					Changes are saved as-is and apply to every connected device.
				</Text>
				<Textarea
					autosize
					value={stateJsonText}
					onChange={(e) => handleInput(e.target.value)}
				/>
				{errorMessage !== "" && <Text c="red">{errorMessage}</Text>}
				<Group justify="flex-end">
					<Button disabled={!canSave} onClick={handleSave}>
						Save
					</Button>
				</Group>
			</Stack>
		</Modal>
	);
}
