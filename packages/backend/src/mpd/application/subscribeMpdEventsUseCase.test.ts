import { create } from "@bufbuild/protobuf";
import {
	MpdEvent_EventType,
	MpdEventSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_event_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdSubscriptionHandler } from "../services/MpdClient.js";
import { subscribeMpdEventsUseCase } from "./subscribeMpdEventsUseCase.js";
import { createMpdClient, createProfile } from "./testHelpers.js";

describe("subscribeMpdEventsUseCase", () => {
	it("returns profile and handler promise", async () => {
		const handler: MpdSubscriptionHandler = () => {};
		const event = create(MpdEventSchema, {
			eventType: MpdEvent_EventType.PLAYER,
		});
		const mpdClient = createMpdClient({
			subscribe: vi.fn().mockImplementation(async (_profile, callback) => {
				callback(event);
				return handler;
			}),
		});
		const onEvent = vi.fn();

		const result = await subscribeMpdEventsUseCase({
			profile: createProfile(),
			onEvent,
			mpdClient: mpdClient,
		});

		expect(result.profile).toMatchObject({
			name: "default",
			host: "localhost",
			port: 6600,
		});
		expect(result.handlerPromise).toBeInstanceOf(Promise);
		expect(onEvent).toHaveBeenCalledWith(event);
	});

	it("propagates subscribe errors", async () => {
		const mpdClient = createMpdClient();
		const onEvent = vi.fn();
		const expected = new Error("subscribe failed");
		mpdClient.subscribe = vi.fn().mockRejectedValue(expected);

		const result = await subscribeMpdEventsUseCase({
			profile: createProfile(),
			onEvent,
			mpdClient: mpdClient,
		});

		await expect(result.handlerPromise).rejects.toThrow("subscribe failed");
	});
});
