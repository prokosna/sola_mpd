import { toJson } from "@bufbuild/protobuf";
import { MantineProvider } from "@mantine/core";
import {
	type MpdProfile,
	MpdProfileSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SettingsStatesEditor } from "./SettingsStatesEditor";

// Mantine's Textarea autosize calls ownerDocument.defaultView.addEventListener,
// which is undefined inside happy-dom Modal portals.
vi.mock("@mantine/core", async (importOriginal) => {
	const actual = await importOriginal<typeof import("@mantine/core")>();
	return {
		...actual,
		Textarea: ({
			value,
			onChange,
		}: {
			value?: string;
			onChange?: React.ChangeEventHandler<HTMLTextAreaElement>;
		}) => <textarea value={value} onChange={onChange} />,
	};
});

function createProfile(overrides: Partial<MpdProfile> = {}): MpdProfile {
	return {
		$typeName: MpdProfileSchema.typeName,
		name: "default",
		host: "localhost",
		port: 6600,
		password: "",
		...overrides,
	};
}

function toFormattedJson(profile: MpdProfile): string {
	return JSON.stringify(toJson(MpdProfileSchema, profile), null, 2);
}

describe("SettingsStatesEditor", () => {
	afterEach(() => {
		cleanup();
		document.body.innerHTML = "";
	});

	it("resets discarded edits and Save state after closing and reopening", () => {
		const initialState = createProfile();
		const onSave = vi.fn(async () => true);
		const onClose = vi.fn();

		const { rerender } = render(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={initialState}
					onSave={onSave}
					isOpen={true}
					onClose={onClose}
				/>
			</MantineProvider>,
		);

		const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
		const saveButton = screen.getByRole("button", {
			name: "Save",
		}) as HTMLButtonElement;
		expect(saveButton.disabled).toBe(true);

		// Edit to valid JSON A -> Save becomes enabled.
		const editedValid = toFormattedJson(
			createProfile({ name: "edited", port: 6601 }),
		);
		fireEvent.change(textarea, { target: { value: editedValid } });
		expect(saveButton.disabled).toBe(false);

		// Edit to invalid JSON -> error message shown, Save disabled.
		fireEvent.change(textarea, { target: { value: "{invalid json" } });
		expect(screen.getByText("Invalid JSON string")).toBeDefined();
		expect(saveButton.disabled).toBe(true);

		// Close modal via Escape key (triggers Modal's onClose -> handleClose).
		fireEvent.keyDown(textarea, { key: "Escape", code: "Escape" });
		expect(onClose).toHaveBeenCalledTimes(1);

		rerender(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={initialState}
					onSave={onSave}
					isOpen={false}
					onClose={onClose}
				/>
			</MantineProvider>,
		);

		// Reopen modal: textarea, error message, and Save button must be reset.
		rerender(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={initialState}
					onSave={onSave}
					isOpen={true}
					onClose={onClose}
				/>
			</MantineProvider>,
		);

		const reopenedTextarea = screen.getByRole("textbox") as HTMLTextAreaElement;
		const reopenedSave = screen.getByRole("button", {
			name: "Save",
		}) as HTMLButtonElement;
		expect(reopenedTextarea.value).toBe(toFormattedJson(initialState));
		expect(screen.queryByText("Invalid JSON string")).toBeNull();
		expect(reopenedSave.disabled).toBe(true);
		expect(onSave).not.toHaveBeenCalled();
	});

	it("resets stale parsed state and error message when state prop updates externally", () => {
		const initialState = createProfile();
		const externalState = createProfile({
			name: "from-peer",
			host: "192.168.1.10",
		});
		const onSave = vi.fn(async () => true);
		const onClose = vi.fn();

		const { rerender } = render(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={initialState}
					onSave={onSave}
					isOpen={true}
					onClose={onClose}
				/>
			</MantineProvider>,
		);

		const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
		const saveButton = screen.getByRole("button", {
			name: "Save",
		}) as HTMLButtonElement;

		// Make a valid edit, then an invalid edit so both parsed state and error exist.
		fireEvent.change(textarea, {
			target: { value: toFormattedJson(createProfile({ name: "local-edit" })) },
		});
		expect(saveButton.disabled).toBe(false);

		fireEvent.change(textarea, { target: { value: "{broken" } });
		expect(screen.getByText("Invalid JSON string")).toBeDefined();
		expect(saveButton.disabled).toBe(true);

		// External state update arrives (e.g. peer broadcast).
		rerender(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={externalState}
					onSave={onSave}
					isOpen={true}
					onClose={onClose}
				/>
			</MantineProvider>,
		);

		expect(textarea.value).toBe(toFormattedJson(externalState));
		expect(screen.queryByText("Invalid JSON string")).toBeNull();
		expect(saveButton.disabled).toBe(true);
	});

	it("disables Save when edited back to the base JSON", () => {
		const initialState = createProfile();
		const baseText = toFormattedJson(initialState);

		render(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={initialState}
					onSave={async () => true}
					isOpen={true}
					onClose={() => {}}
				/>
			</MantineProvider>,
		);

		const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
		const saveButton = screen.getByRole("button", {
			name: "Save",
		}) as HTMLButtonElement;

		fireEvent.change(textarea, {
			target: { value: toFormattedJson(createProfile({ port: 6602 })) },
		});
		expect(saveButton.disabled).toBe(false);

		fireEvent.change(textarea, { target: { value: baseText } });
		expect(saveButton.disabled).toBe(true);
	});

	it("calls onSave with parsed message and closes when onSave returns true", async () => {
		const initialState = createProfile();
		const updatedState = createProfile({
			name: "updated",
			host: "10.0.0.2",
			port: 6605,
		});
		const onSave = vi.fn(async () => true);
		const onClose = vi.fn();

		render(
			<MantineProvider>
				<SettingsStatesEditor
					schema={MpdProfileSchema}
					state={initialState}
					onSave={onSave}
					isOpen={true}
					onClose={onClose}
				/>
			</MantineProvider>,
		);

		const textarea = screen.getByRole("textbox") as HTMLTextAreaElement;
		const saveButton = screen.getByRole("button", {
			name: "Save",
		}) as HTMLButtonElement;

		fireEvent.change(textarea, {
			target: { value: toFormattedJson(updatedState) },
		});
		expect(saveButton.disabled).toBe(false);

		fireEvent.click(saveButton);

		await waitFor(() => {
			expect(onSave).toHaveBeenCalledTimes(1);
			expect(onSave).toHaveBeenCalledWith(updatedState);
			expect(onClose).toHaveBeenCalledTimes(1);
		});
	});
});
