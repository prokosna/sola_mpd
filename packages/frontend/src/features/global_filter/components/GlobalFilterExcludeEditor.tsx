import { Stack, TextInput } from "@mantine/core";
import type { KeyboardEvent } from "react";

type Props = {
	initialText: string;
	onChange: (text: string) => void;
	onKeyDown: (e: KeyboardEvent) => void;
};

export function GlobalFilterExcludeEditor(props: Props) {
	return (
		<Stack gap="xs" w={300} maw="80vw">
			<TextInput
				label="Exclude songs containing"
				description={
					'Songs matching any word are hidden. Use "quotes" for phrases.'
				}
				autoFocus
				defaultValue={props.initialText}
				onChange={(e) => props.onChange(e.target.value)}
				onKeyDown={props.onKeyDown}
			/>
		</Stack>
	);
}
