import { Button, Group, Stack, Text, TextInput } from "@mantine/core";

import { useAdvancedSearchSettingsEditor } from "../hooks/useAdvancedSearchSettingsEditor";

export function AdvancedSearchSettingsEditor() {
	const {
		isDisabled,
		isSaving,
		endpoint,
		errorMessage,
		canSave,
		canClear,
		onEndpointChange,
		onSubmit,
		onClear,
	} = useAdvancedSearchSettingsEditor();

	return (
		<Stack gap={12}>
			<form
				onSubmit={(e) => {
					e.preventDefault();
					void onSubmit();
				}}
				noValidate
			>
				<Stack gap={12}>
					<TextInput
						type="url"
						label="Lainbow endpoint"
						placeholder="http://localhost:8000"
						value={endpoint}
						disabled={isDisabled || isSaving}
						error={errorMessage}
						onChange={(event) => onEndpointChange(event.currentTarget.value)}
					/>
					<Group gap={8}>
						<Button
							type="submit"
							size="xs"
							disabled={!canSave}
							loading={isSaving}
						>
							Save
						</Button>
						{canClear && (
							<Button
								type="button"
								variant="outline"
								size="xs"
								disabled={isDisabled || isSaving}
								onClick={() => {
									void onClear();
								}}
							>
								Clear
							</Button>
						)}
					</Group>
				</Stack>
			</form>
			<Text size="sm" c="dimmed">
				URL of the Lainbow server used for Similarity Search and Text-to-Music
				Search. Leave empty to disable Advanced Search.
			</Text>
		</Stack>
	);
}
