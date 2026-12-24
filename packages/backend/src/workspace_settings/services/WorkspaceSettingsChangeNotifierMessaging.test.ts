import { SOCKETIO_WORKSPACE_SETTINGS_CHANGED } from "@sola_mpd/shared/src/const/socketio.js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createFakeMessagingServer } from "../../lib/messaging/fakeMessagingServer.js";
import { WorkspaceSettingsChangeNotifierMessaging } from "./WorkspaceSettingsChangeNotifierMessaging.js";

describe("WorkspaceSettingsChangeNotifierMessaging", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("broadcasts the change to every peer", () => {
		const fake = createFakeMessagingServer();

		new WorkspaceSettingsChangeNotifierMessaging(fake.server).changed();

		expect(fake.broadcast).toHaveBeenCalledExactlyOnceWith(
			SOCKETIO_WORKSPACE_SETTINGS_CHANGED,
			new Uint8Array(0),
		);
	});

	it("does not throw when the broadcast fails", () => {
		const fake = createFakeMessagingServer();
		fake.broadcast.mockImplementation(() => {
			throw new Error("broadcast failed");
		});
		vi.spyOn(console, "error").mockImplementation(() => {});

		expect(() =>
			new WorkspaceSettingsChangeNotifierMessaging(fake.server).changed(),
		).not.toThrow();
	});
});
