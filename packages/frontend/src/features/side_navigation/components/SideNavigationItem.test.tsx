import { MantineProvider } from "@mantine/core";
import { render, screen } from "@testing-library/react";
import { createStore } from "jotai";
import { Provider } from "jotai/react";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it } from "vitest";

import { SideNavigationItem } from "./SideNavigationItem";

function renderItem(isCompact: boolean) {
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

	it("renders the visible label when expanded", () => {
		renderItem(false);

		const navItem = screen.getByLabelText("Play Queue");
		expect(navItem.getAttribute("aria-label")).toBe("Play Queue");
		expect(screen.getByText("Play Queue")).toBeDefined();
	});
});
