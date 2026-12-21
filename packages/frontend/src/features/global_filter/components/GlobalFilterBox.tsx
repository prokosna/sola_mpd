import { Group } from "@mantine/core";

import { GlobalFilterExclude } from "./GlobalFilterExclude";
import { GlobalFilterIncludeInput } from "./GlobalFilterIncludeInput";

export function GlobalFilterBox() {
	return (
		<Group w="100%" miw={100} maw={760} wrap="nowrap" gap="xs">
			<GlobalFilterIncludeInput />
			<GlobalFilterExclude />
		</Group>
	);
}
