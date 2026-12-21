import { Popover } from "@mantine/core";

import { useGlobalFilterExcludeProps } from "../hooks/useGlobalFilterExcludeProps";
import { GlobalFilterExcludeButton } from "./GlobalFilterExcludeButton";
import { GlobalFilterExcludeEditor } from "./GlobalFilterExcludeEditor";
import { GlobalFilterExcludePill } from "./GlobalFilterExcludePill";

export function GlobalFilterExclude() {
	const props = useGlobalFilterExcludeProps();

	return (
		<Popover
			opened={props.isOpened}
			onChange={props.handleOpenedChange}
			position="bottom-end"
			shadow="md"
			withRoles={false}
		>
			<Popover.Target>
				<div style={{ flexShrink: 0 }}>
					{props.isActive ? (
						<GlobalFilterExcludePill
							text={props.pillText}
							isCompact={props.isPillCompact}
							isOpened={props.isOpened}
							onClick={props.handleToggle}
							onClear={props.handleClear}
						/>
					) : (
						<GlobalFilterExcludeButton
							isOpened={props.isOpened}
							onClick={props.handleToggle}
						/>
					)}
				</div>
			</Popover.Target>
			<Popover.Dropdown role="dialog" aria-label="Exclude songs">
				<GlobalFilterExcludeEditor
					key={props.editorKey}
					initialText={props.excludeText}
					onChange={props.handleTextChange}
					onKeyDown={props.handleInputKeyDown}
				/>
			</Popover.Dropdown>
		</Popover>
	);
}
