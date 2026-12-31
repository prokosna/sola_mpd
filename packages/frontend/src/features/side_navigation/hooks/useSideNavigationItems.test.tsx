import { renderHook } from "@testing-library/react";
import { createStore, Provider } from "jotai";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { pathnameAtom } from "../../location/states/atoms/locationAtom";
import type { SideNavigationItemProps } from "../components/SideNavigationItem";
import { useSideNavigationItems } from "./useSideNavigationItems";

describe("useSideNavigationItems", () => {
	it("sets isSelected on new objects without mutating baseItems", () => {
		const store = createStore();
		store.set(pathnameAtom, "/queue");
		const baseItems: SideNavigationItemProps[] = [
			{
				name: "Play Queue",
				icon: null,
				link: "/queue",
				isCompact: false,
			},
			{
				name: "Browser",
				icon: null,
				link: "/browser",
				isCompact: false,
				isSelected: true,
			},
		];

		const wrapper = ({ children }: { children: ReactNode }) => (
			<Provider store={store}>{children}</Provider>
		);
		const { result } = renderHook(() => useSideNavigationItems(baseItems), {
			wrapper,
		});

		expect(result.current[0]).not.toBe(baseItems[0]);
		expect(result.current[1]).not.toBe(baseItems[1]);
		expect(result.current[0].isSelected).toBe(true);
		expect(result.current[1].isSelected).toBe(false);
		expect(baseItems[0].isSelected).toBeUndefined();
		expect(baseItems[1].isSelected).toBe(true);
	});
});
