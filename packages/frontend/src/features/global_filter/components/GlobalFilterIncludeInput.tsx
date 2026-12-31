import { ActionIcon, TextInput, ThemeIcon } from "@mantine/core";
import { IconSearch, IconX } from "@tabler/icons-react";

import { useGlobalFilterIncludeInputProps } from "../hooks/useGlobalFilterIncludeInputProps";

export function GlobalFilterIncludeInput() {
	const { inputRef, initialText, hasText, handleChange, handleClear } =
		useGlobalFilterIncludeInputProps();

	return (
		<TextInput
			flex={1}
			miw={100}
			ref={inputRef}
			size="md"
			placeholder="Filter songs..."
			defaultValue={initialText}
			leftSection={
				<ThemeIcon variant="transparent" color="gray.5">
					<IconSearch />
				</ThemeIcon>
			}
			leftSectionPointerEvents="none"
			onChange={(e) => {
				handleChange(e.target.value);
			}}
			rightSection={
				hasText ? (
					<ActionIcon
						variant="transparent"
						color="gray.5"
						aria-label="Clear filter"
						onClick={handleClear}
					>
						<IconX />
					</ActionIcon>
				) : undefined
			}
		/>
	);
}
