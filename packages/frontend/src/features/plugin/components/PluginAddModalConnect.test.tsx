import { MantineProvider } from "@mantine/core";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useHandlePluginConnected } from "../hooks/useHandlePluginConnected";
import { PluginAddModalConnect } from "./PluginAddModalConnect";

vi.mock("../hooks/useHandlePluginConnected", () => ({
	useHandlePluginConnected: vi.fn(),
}));

describe("PluginAddModalConnect", () => {
	const handlePluginConnected = vi.fn(async () => {});

	beforeEach(() => {
		handlePluginConnected.mockClear();
		vi.mocked(useHandlePluginConnected).mockReturnValue({
			errorMessage: "",
			handlePluginConnected,
		});
	});

	it("prevents default and connects once when the form is submitted", () => {
		const { container } = render(
			<MantineProvider>
				<PluginAddModalConnect setPluginToAdd={vi.fn()} />
			</MantineProvider>,
		);

		const form = container.querySelector("form");
		expect(form).not.toBeNull();
		if (form === null) {
			return;
		}

		const submitEvent = createEvent.submit(form);
		fireEvent(form, submitEvent);

		expect(submitEvent.defaultPrevented).toBe(true);
		expect(handlePluginConnected).toHaveBeenCalledTimes(1);
	});

	it("connects once when clicking the Connect button", () => {
		render(
			<MantineProvider>
				<PluginAddModalConnect setPluginToAdd={vi.fn()} />
			</MantineProvider>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Connect" }));

		expect(handlePluginConnected).toHaveBeenCalledTimes(1);
	});
});
