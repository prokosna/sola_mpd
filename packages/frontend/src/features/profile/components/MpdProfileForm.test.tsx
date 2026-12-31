import { create } from "@bufbuild/protobuf";
import { MantineProvider } from "@mantine/core";
import {
	MpdCommand_Connection_PingResponseSchema,
	type MpdResponse,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdProfileSchema,
	MpdProfileStateSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import {
	cleanup,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { showNotification } from "../../../lib/mantine/showNotification";
import { type MpdClient, mpdClientAtom } from "../../mpd";
import {
	mpdProfileStateAsyncAtom,
	mpdProfileStateAtom,
} from "../states/atoms/mpdProfileAtom";
import { mpdProfileStateRepositoryAtom } from "../states/atoms/mpdProfileStateRepositoryAtom";

import { MpdProfileForm } from "./MpdProfileForm";

vi.mock("../../../lib/mantine/showNotification", () => ({
	showNotification: vi.fn(),
}));

function createPingSuccessClient(): MpdClient {
	return {
		command: vi.fn().mockResolvedValue(
			create(MpdResponseSchema, {
				command: {
					case: "ping",
					value: create(MpdCommand_Connection_PingResponseSchema, {
						version: "0.23.5",
					}),
				},
			}),
		),
		commandBulk: vi.fn(),
	};
}

async function setup(
	existingNames: string[] = [],
	mpdClient: MpdClient = createPingSuccessClient(),
) {
	const store = createStore();
	const save = vi.fn(async () => {});
	const state = create(MpdProfileStateSchema, {
		profiles: existingNames.map((name) =>
			create(MpdProfileSchema, { name, host: "localhost", port: 6600 }),
		),
	});

	store.set(mpdClientAtom, mpdClient);
	store.set(mpdProfileStateRepositoryAtom, {
		fetch: vi.fn().mockResolvedValue(state),
		save,
	});
	store.set(mpdProfileStateAsyncAtom, Promise.resolve(state));
	store.get(mpdProfileStateAtom);
	await new Promise((resolve) => setTimeout(resolve, 0));

	const onProfileCreated = vi.fn(async () => {});
	const onCancelled = vi.fn(async () => {});

	render(
		<Provider store={store}>
			<MantineProvider>
				<MpdProfileForm
					onProfileCreated={onProfileCreated}
					onCancelled={onCancelled}
				/>
			</MantineProvider>
		</Provider>,
	);

	return { mpdClient, save, onProfileCreated, onCancelled };
}

function fillValidFields() {
	fireEvent.change(screen.getByLabelText(/Name/), {
		target: { value: "My MPD" },
	});
	fireEvent.change(screen.getByLabelText(/Host/), {
		target: { value: "localhost" },
	});
	fireEvent.change(screen.getByLabelText(/Port/), {
		target: { value: "6600" },
	});
}

describe("MpdProfileForm", () => {
	beforeEach(() => {
		vi.mocked(showNotification).mockClear();
	});

	afterEach(() => {
		cleanup();
	});

	it("validates form fields before calling validateMpdProfile on Test", async () => {
		const { mpdClient } = await setup(["Existing"]);

		// Empty fields
		fireEvent.click(screen.getByRole("button", { name: "Test" }));
		expect(mpdClient.command).not.toHaveBeenCalled();
		expect(screen.getByText("Name is required")).toBeTruthy();
		expect(screen.getByText("Host is required")).toBeTruthy();
		expect(screen.getByText("Port must be between 1 and 65535")).toBeTruthy();
		expect(
			(screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
				.disabled,
		).toBe(true);

		// Duplicate name and out-of-range port
		fireEvent.change(screen.getByLabelText(/Name/), {
			target: { value: "Existing" },
		});
		fireEvent.change(screen.getByLabelText(/Host/), {
			target: { value: "localhost" },
		});
		fireEvent.change(screen.getByLabelText(/Port/), {
			target: { value: "70000" },
		});

		fireEvent.click(screen.getByRole("button", { name: "Test" }));
		expect(mpdClient.command).not.toHaveBeenCalled();
		expect(screen.getByText("Name already exists")).toBeTruthy();
		expect(screen.getByText("Port must be between 1 and 65535")).toBeTruthy();
	});

	it.each([
		{ label: /Name/, value: "Changed Name" },
		{ label: /Host/, value: "192.168.1.10" },
		{ label: /Port/, value: "6601" },
		{ label: /Password/, value: "secret" },
	])(
		"resets validation state when $label is edited after a successful Test",
		async ({ label, value }) => {
			await setup();
			fillValidFields();

			fireEvent.click(screen.getByRole("button", { name: "Test" }));
			await screen.findByText("Successfully connected!");
			expect(
				(screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
					.disabled,
			).toBe(false);

			fireEvent.change(screen.getByLabelText(label), {
				target: { value },
			});

			expect(screen.queryByText("Successfully connected!")).toBeNull();
			expect(
				(screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
					.disabled,
			).toBe(true);
		},
	);

	it("persists the profile on Save after a successful Test", async () => {
		const { save, onProfileCreated } = await setup();
		fillValidFields();

		fireEvent.click(screen.getByRole("button", { name: "Test" }));
		await screen.findByText("Successfully connected!");

		fireEvent.click(screen.getByRole("button", { name: "Save" }));

		await waitFor(() => expect(save).toHaveBeenCalledTimes(1));
		expect(save).toHaveBeenCalledWith(
			expect.objectContaining({
				profiles: [
					expect.objectContaining({
						name: "My MPD",
						host: "localhost",
						port: 6600,
					}),
				],
			}),
		);
		expect(onProfileCreated).toHaveBeenCalledTimes(1);
		expect(showNotification).toHaveBeenCalledWith(
			expect.objectContaining({ status: "success" }),
		);
	});

	it("ignores a late validation success when an input is edited while Test is in flight", async () => {
		let resolveCommand!: (value: MpdResponse) => void;
		const mpdClient: MpdClient = {
			command: vi.fn(
				() =>
					new Promise<MpdResponse>((resolve) => {
						resolveCommand = resolve;
					}),
			),
			commandBulk: vi.fn(),
		};

		await setup([], mpdClient);
		fillValidFields();

		fireEvent.click(screen.getByRole("button", { name: "Test" }));
		await waitFor(() => expect(mpdClient.command).toHaveBeenCalledTimes(1));

		fireEvent.change(screen.getByLabelText(/Host/), {
			target: { value: "192.168.1.10" },
		});

		resolveCommand(
			create(MpdResponseSchema, {
				command: {
					case: "ping",
					value: create(MpdCommand_Connection_PingResponseSchema, {
						version: "0.23.5",
					}),
				},
			}),
		);
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(screen.queryByText("Successfully connected!")).toBeNull();
		expect(
			(screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
				.disabled,
		).toBe(true);
	});

	it("ignores a late validation failure when an input is edited while Test is in flight", async () => {
		let rejectCommand!: (reason?: unknown) => void;
		const mpdClient: MpdClient = {
			command: vi.fn(
				() =>
					new Promise<MpdResponse>((_, reject) => {
						rejectCommand = reject;
					}),
			),
			commandBulk: vi.fn(),
		};

		await setup([], mpdClient);
		fillValidFields();

		fireEvent.click(screen.getByRole("button", { name: "Test" }));
		await waitFor(() => expect(mpdClient.command).toHaveBeenCalledTimes(1));

		fireEvent.change(screen.getByLabelText(/Host/), {
			target: { value: "192.168.1.10" },
		});

		rejectCommand(new Error("Connection refused"));
		await new Promise((resolve) => setTimeout(resolve, 0));

		expect(screen.queryByText(/Connection refused/)).toBeNull();
		expect(
			(screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
				.disabled,
		).toBe(true);
	});
});
