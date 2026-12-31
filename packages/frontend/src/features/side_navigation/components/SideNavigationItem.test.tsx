import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { createStore } from "jotai";
import { Provider } from "jotai/react";
import type { ReactNode } from "react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { SideNavigationItem } from "./SideNavigationItem";

function renderItem(isCompact: boolean, rightSection?: ReactNode) {
	const store = createStore();
	render(
		<MantineProvider>
			<Provider store={store}>
				<MemoryRouter>
					<SideNavigationItem
						name="Play Queue"
						icon={<span data-testid="nav-icon" />}
						link="/home/play_queue"
						isCompact={isCompact}
						rightSection={rightSection}
					/>
				</MemoryRouter>
			</Provider>
		</MantineProvider>,
	);
}

describe("SideNavigationItem", () => {
	beforeEach(() => {
		document.body.innerHTML = "";
	});

	it("exposes an accessible name when collapsed in compact mode", () => {
		renderItem(true);

		const navItem = screen.getByLabelText("Play Queue");
		expect(navItem.getAttribute("aria-label")).toBe("Play Queue");
		expect(screen.queryByText("Play Queue")).toBeNull();
	});

	it("preserves natural label and rightSection text when expanded", () => {
		renderItem(false, <span role="img" aria-label="Slow compatibility mode" />);

		const label = screen.getByText("Play Queue");
		const navItem = label.closest("a");
		const indicator = screen.getByLabelText("Slow compatibility mode");

		expect(navItem).not.toBeNull();
		expect(navItem?.getAttribute("aria-label")).toBeNull();
		expect(navItem?.contains(indicator)).toBe(true);
	});
});
