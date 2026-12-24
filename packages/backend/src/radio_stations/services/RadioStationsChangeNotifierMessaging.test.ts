import { SOCKETIO_RADIO_STATIONS_CHANGED } from "@sola_mpd/shared/src/const/socketio.js";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createFakeMessagingServer } from "../../lib/messaging/fakeMessagingServer.js";
import { RadioStationsChangeNotifierMessaging } from "./RadioStationsChangeNotifierMessaging.js";

describe("RadioStationsChangeNotifierMessaging", () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it("broadcasts the change to every peer", () => {
		const fake = createFakeMessagingServer();

		new RadioStationsChangeNotifierMessaging(fake.server).changed();

		expect(fake.broadcast).toHaveBeenCalledExactlyOnceWith(
			SOCKETIO_RADIO_STATIONS_CHANGED,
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
			new RadioStationsChangeNotifierMessaging(fake.server).changed(),
		).not.toThrow();
	});
});
