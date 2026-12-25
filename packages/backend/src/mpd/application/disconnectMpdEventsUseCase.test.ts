import { create } from "@bufbuild/protobuf";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdSubscriptionHandler } from "../services/MpdClient.js";
import { disconnectMpdEventsUseCase } from "./disconnectMpdEventsUseCase.js";
import { createMpdClient } from "./testHelpers.js";

describe("disconnectMpdEventsUseCase", () => {
	it("unsubscribes one profile handler", async () => {
		const handler: MpdSubscriptionHandler = () => {};
		const profile = create(MpdProfileSchema, {
			name: "default",
			host: "localhost",
			port: 6600,
			password: "",
		});
		const mpdClient = createMpdClient({
			unsubscribe: vi.fn().mockResolvedValue(true),
			listPlaylistEntries: vi.fn(),
			readEmbeddedPicture: vi.fn(),
			readFolderPicture: vi.fn(),
			readSongTags: vi.fn(),
		});

		await disconnectMpdEventsUseCase({
			profile,
			handlerPromise: Promise.resolve(handler),
			mpdClient: mpdClient,
		});

		expect(mpdClient.unsubscribe).toHaveBeenCalledTimes(1);
		expect(mpdClient.unsubscribe).toHaveBeenCalledWith(profile, handler);
	});
});
