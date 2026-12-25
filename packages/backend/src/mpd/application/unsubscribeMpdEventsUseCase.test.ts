import { describe, expect, it, vi } from "vitest";
import type { MpdSubscriptionHandler } from "../services/MpdClient.js";
import { createMpdClient, createProfile } from "./testHelpers.js";
import { unsubscribeMpdEventsUseCase } from "./unsubscribeMpdEventsUseCase.js";

describe("unsubscribeMpdEventsUseCase", () => {
	it("returns undefined when handler is missing", async () => {
		const mpdClient = createMpdClient();

		const result = await unsubscribeMpdEventsUseCase({
			profile: createProfile(),
			handlerPromise: undefined,
			mpdClient: mpdClient,
		});

		expect(result).toBeUndefined();
		expect(mpdClient.unsubscribe).not.toHaveBeenCalled();
	});

	it("unsubscribes and returns profile", async () => {
		const handler: MpdSubscriptionHandler = () => {};
		const mpdClient = createMpdClient({
			unsubscribe: vi.fn().mockResolvedValue(true),
			listPlaylistEntries: vi.fn(),
			readEmbeddedPicture: vi.fn(),
			readFolderPicture: vi.fn(),
			readSongTags: vi.fn(),
		});

		const result = await unsubscribeMpdEventsUseCase({
			profile: createProfile(),
			handlerPromise: Promise.resolve(handler),
			mpdClient: mpdClient,
		});

		expect(result).toMatchObject({
			name: "default",
			host: "localhost",
			port: 6600,
		});
		expect(mpdClient.unsubscribe).toHaveBeenCalledTimes(1);
	});
});
