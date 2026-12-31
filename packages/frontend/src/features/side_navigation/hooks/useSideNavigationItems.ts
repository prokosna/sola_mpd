import { useAtomValue } from "jotai";
import { useMemo } from "react";

import { pathnameAtom } from "../../location/states/atoms/locationAtom";
import type { SideNavigationItemProps } from "../components/SideNavigationItem";

export function useSideNavigationItems(
	baseItems: SideNavigationItemProps[],
): SideNavigationItemProps[] {
	const pathname = useAtomValue(pathnameAtom);

	return useMemo(
		() =>
			baseItems.map((item) => ({
				...item,
				isSelected: item.link === pathname,
			})),
		[baseItems, pathname],
	);
}
