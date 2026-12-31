import { NavLink, Tooltip } from "@mantine/core";
import { useSetAtom } from "jotai";
import type { ReactNode } from "react";
import { useNavigate } from "react-router";
import { incrementTransitionCounterActionAtom } from "../../location/states/actions/incrementTransitionCounterActionAtom";

export type SideNavigationItemProps = {
	name: string;
	icon: ReactNode;
	link: string;
	isSelected?: boolean;
	isCompact: boolean;
	rightSection?: ReactNode;
};

export function SideNavigationItem(props: SideNavigationItemProps) {
	const navigate = useNavigate();
	const incrementTransitionCounter = useSetAtom(
		incrementTransitionCounterActionAtom,
	);

	const handleNavigation = (to: string) => {
		incrementTransitionCounter();
		navigate(to);
	};

	return (
		<Tooltip label={props.name} position="right" disabled={!props.isCompact}>
			<NavLink
				onClick={(e) => {
					e.preventDefault();
					handleNavigation(props.link);
				}}
				label={props.isCompact ? null : props.name}
				aria-label={props.isCompact ? props.name : undefined}
				leftSection={props.icon}
				rightSection={props.rightSection}
				variant="fill"
				active={props.isSelected}
			/>
		</Tooltip>
	);
}
