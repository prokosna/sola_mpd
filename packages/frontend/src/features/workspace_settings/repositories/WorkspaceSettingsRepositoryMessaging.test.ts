import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { SOCKETIO_WORKSPACE_SETTINGS_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
import {
	WorkspaceSettingsRequestSchema,
	WorkspaceSettingsResponseSchema,
	WorkspaceSettingsSchema,
} from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { describe, expect, it, vi } from "vitest";

import type { MessagingClient } from "../../../lib/messaging/MessagingClient";
import { WorkspaceSettingsRepositoryMessaging } from "./WorkspaceSettingsRepositoryMessaging";

const settings = create(WorkspaceSettingsSchema, {
	coverArt: { webSourcesEnabled: true },
});

const createClient = (
	init: Parameters<typeof create<typeof WorkspaceSettingsResponseSchema>>[1] = {
		result: { case: "settings", value: settings },
	},
) => {
	const fetch = vi.fn(
		async (
			_event: string,
			_payload: Uint8Array,
			decode: (data: Uint8Array) => unknown,
		) =>
			decode(
				toBinary(
					WorkspaceSettingsResponseSchema,
					create(WorkspaceSettingsResponseSchema, init),
				),
			),
	);
	const sentCommand = () => {
		const [event, payload] = fetch.mock.calls[0];
		expect(event).toBe(SOCKETIO_WORKSPACE_SETTINGS_COMMAND);
		return fromBinary(WorkspaceSettingsRequestSchema, payload).command;
	};
	const repository = new WorkspaceSettingsRepositoryMessaging({
		fetch,
	} as unknown as MessagingClient);
	return { repository, sentCommand };
};

describe("WorkspaceSettingsRepositoryMessaging", () => {
	it("gets the settings", async () => {
		const { repository, sentCommand } = createClient();

		await expect(repository.get()).resolves.toEqual(settings);
		expect(sentCommand().case).toBe("get");
	});

	it.each([true, false, undefined])(
		"sends webSourcesEnabled %s as given",
		async (webSourcesEnabled) => {
			const { repository, sentCommand } = createClient();

			await repository.updateCoverArt({ webSourcesEnabled });

			const command = sentCommand();
			expect(command.case).toBe("updateCoverArt");
			expect(
				command.case === "updateCoverArt" && command.value.webSourcesEnabled,
			).toBe(webSourcesEnabled);
		},
	);

	it.each(["http://localhost:8000", "", undefined])(
		"sends advancedSearch endpoint %s as given",
		async (endpoint) => {
			const { repository, sentCommand } = createClient();

			await repository.updateAdvancedSearch({ endpoint });

			const command = sentCommand();
			expect(command.case).toBe("updateAdvancedSearch");
			expect(
				command.case === "updateAdvancedSearch" && command.value.endpoint,
			).toBe(endpoint);
		},
	);

	it("rejects with the backend's message", async () => {
		const { repository } = createClient({
			result: { case: "error", value: { message: "disk full" } },
		});

		await expect(repository.get()).rejects.toThrow("disk full");
	});

	it("rejects a response without a result", async () => {
		const { repository } = createClient({});

		await expect(repository.get()).rejects.toThrow("No workspace settings");
	});
});
