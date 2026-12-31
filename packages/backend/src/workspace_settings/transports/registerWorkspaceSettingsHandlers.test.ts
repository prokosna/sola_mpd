import {
	create,
	fromBinary,
	type MessageInitShape,
	toBinary,
} from "@bufbuild/protobuf";
import { SOCKETIO_WORKSPACE_SETTINGS_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	type WorkspaceSettings,
	WorkspaceSettingsRequestSchema,
	WorkspaceSettingsResponseSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFakeMessagingServer } from "../../lib/messaging/fakeMessagingServer.js";
import { registerWorkspaceSettingsHandlers } from "./registerWorkspaceSettingsHandlers.js";

type Command = MessageInitShape<
	typeof WorkspaceSettingsRequestSchema
>["command"];

const enable: Command = {
	case: "updateCoverArt",
	value: { webSourcesEnabled: true },
};

describe("registerWorkspaceSettingsHandlers", () => {
	let value: WorkspaceSettings;
	const save = vi.fn((next: WorkspaceSettings) => {
		value = next;
	});
	const changed = vi.fn();
	let fake: ReturnType<typeof createFakeMessagingServer>;

	const send = async (command: Command) => {
		const response = await fake.call(
			SOCKETIO_WORKSPACE_SETTINGS_COMMAND,
			toBinary(
				WorkspaceSettingsRequestSchema,
				create(WorkspaceSettingsRequestSchema, { command }),
			),
			fake.createPeer("sender").peer,
		);
		return fromBinary(WorkspaceSettingsResponseSchema, response as Uint8Array)
			.result;
	};

	beforeEach(() => {
		value = create(WorkspaceSettingsSchema, {
			coverArt: { webSourcesEnabled: false },
		});
		save.mockClear();
		changed.mockClear();
		fake = createFakeMessagingServer();
		registerWorkspaceSettingsHandlers(fake.server, {
			workspaceSettingsRepository: {
				get: () => value,
				getStored: () => value,
				save,
			},
			workspaceSettingsChangeNotifier: { changed },
		});
		vi.spyOn(console, "error").mockImplementation(() => {});
	});

	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("gets the settings without notifying", async () => {
		await expect(send({ case: "get", value: {} })).resolves.toMatchObject({
			case: "settings",
			value: { coverArt: { webSourcesEnabled: false } },
		});
		expect(changed).not.toHaveBeenCalled();
	});

	it("saves an update and notifies", async () => {
		await expect(send(enable)).resolves.toMatchObject({
			case: "settings",
			value: { coverArt: { webSourcesEnabled: true } },
		});
		expect(value.coverArt?.webSourcesEnabled).toBe(true);
		expect(changed).toHaveBeenCalledOnce();
	});

	it("responds with an error when saving fails", async () => {
		save.mockImplementationOnce(() => {
			throw new Error("disk full");
		});

		await expect(send(enable)).resolves.toMatchObject({
			case: "error",
			value: { message: expect.stringContaining("disk full") },
		});
		expect(changed).not.toHaveBeenCalled();
	});

	it("responds with an error on a missing command", async () => {
		await expect(send({ case: undefined })).resolves.toMatchObject({
			case: "error",
		});
		expect(save).not.toHaveBeenCalled();
	});

	it("normalizes and saves advanced search endpoint updates", async () => {
		await expect(
			send({
				case: "updateAdvancedSearch",
				value: { endpoint: "http://localhost:8000/" },
			}),
		).resolves.toMatchObject({
			case: "settings",
			value: { advancedSearch: { endpoint: "http://localhost:8000" } },
		});
		expect(value.advancedSearch?.endpoint).toBe("http://localhost:8000");
		expect(changed).toHaveBeenCalledOnce();
	});

	it("responds with an error when an advanced search endpoint is invalid", async () => {
		await expect(
			send({
				case: "updateAdvancedSearch",
				value: { endpoint: "ftp://invalid.example.com" },
			}),
		).resolves.toMatchObject({
			case: "error",
			value: { message: expect.stringContaining("http or https") },
		});
		expect(save).not.toHaveBeenCalled();
		expect(changed).not.toHaveBeenCalled();
	});
});
