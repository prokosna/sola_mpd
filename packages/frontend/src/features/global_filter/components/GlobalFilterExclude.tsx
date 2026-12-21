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
		>
			<Popover.Target>
				<div style={{ flexShrink: 0 }}>
					{props.isActive ? (
						<GlobalFilterExcludePill
							text={props.pillText}
							isCompact={props.isPillCompact}
							isTooltipDisabled={props.isOpened}
							onClick={props.handleToggle}
							onClear={props.handleClear}
						/>
					) : (
						<GlobalFilterExcludeButton
							isTooltipDisabled={props.isOpened}
							onClick={props.handleToggle}
						/>
					)}
				</div>
			</Popover.Target>
			<Popover.Dropdown>
				<GlobalFilterExcludeEditor
					initialText={props.excludeText}
					onChange={props.handleTextChange}
					onKeyDown={props.handleInputKeyDown}
				/>
			</Popover.Dropdown>
		</Popover>
	);
}
