import { create } from "@bufbuild/protobuf";
import { MantineProvider } from "@mantine/core";
import {
	PluginInfoSchema,
	PluginSchema,
} from "@sola_mpd/shared/src/models/plugin/plugin_pb.js";
import { createEvent, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { usePluginExecutionModalStartProps } from "../hooks/usePluginExecutionModalStartProps";
import { PluginExecutionModalStart } from "./PluginExecutionModalStart";

vi.mock("../hooks/usePluginExecutionModalStartProps", () => ({
	usePluginExecutionModalStartProps: vi.fn(),
}));

describe("PluginExecutionModalStart", () => {
	const onParameterChanged = vi.fn();
	const onExecuted = vi.fn();
	const onCanceled = vi.fn();

	const plugin = create(PluginSchema, {
		info: create(PluginInfoSchema, {
			name: "p",
			contextMenuTitle: "Run Plugin",
			requiredRequestParameters: ["query"],
		}),
	});

	beforeEach(() => {
		onParameterChanged.mockClear();
		onExecuted.mockClear();
		onCanceled.mockClear();
		vi.mocked(usePluginExecutionModalStartProps).mockReturnValue({
			isPreviousPluginStillRunning: false,
			parameterValues: new Map(),
			errorMessage: "",
			onParameterChanged,
			onExecuted,
			onCanceled,
		});
	});

	it("prevents default and executes once when the form is submitted", () => {
		const { container } = render(
			<MantineProvider>
				<PluginExecutionModalStart plugin={plugin} songs={[]} />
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
		expect(onExecuted).toHaveBeenCalledTimes(1);
	});

	it("executes once when clicking the Execute button", () => {
		render(
			<MantineProvider>
				<PluginExecutionModalStart plugin={plugin} songs={[]} />
			</MantineProvider>,
		);

		fireEvent.click(screen.getByRole("button", { name: "Execute" }));

		expect(onExecuted).toHaveBeenCalledTimes(1);
	});

	it("prevents default without executing when a previous plugin is still running", () => {
		vi.mocked(usePluginExecutionModalStartProps).mockReturnValue({
			isPreviousPluginStillRunning: true,
			parameterValues: new Map(),
			errorMessage: "",
			onParameterChanged,
			onExecuted,
			onCanceled,
		});

		const { container } = render(
			<MantineProvider>
				<PluginExecutionModalStart plugin={plugin} songs={[]} />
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
		expect(onExecuted).not.toHaveBeenCalled();
	});

	it("cancels without submitting when clicking the Cancel button", () => {
		const { container } = render(
			<MantineProvider>
				<PluginExecutionModalStart plugin={plugin} songs={[]} />
			</MantineProvider>,
		);

		const form = container.querySelector("form");
		expect(form).not.toBeNull();
		const onSubmitSpy = vi.fn();
		form?.addEventListener("submit", onSubmitSpy);

		fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

		expect(onCanceled).toHaveBeenCalledTimes(1);
		expect(onExecuted).not.toHaveBeenCalled();
		expect(onSubmitSpy).not.toHaveBeenCalled();
	});
});
