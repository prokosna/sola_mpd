import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { SOCKETIO_ADVANCED_SEARCH } from "@sola_mpd/shared/src/const/socketio.js";
import {
	AdvancedSearchRequestSchema,
	AdvancedSearchResponseSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { WorkspaceSettingsSchema } from "@sola_mpd/shared/src/models/workspace_settings_pb.js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createFakeMessagingServer } from "../../lib/messaging/fakeMessagingServer.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import type { AdvancedSearchApi } from "../services/AdvancedSearchApi.js";
import { registerAdvancedSearchHandlers } from "./registerAdvancedSearchHandlers.js";

describe("registerAdvancedSearchHandlers", () => {
	const advancedSearchApi = { fetchStats: vi.fn() };
	let fake: ReturnType<typeof createFakeMessagingServer>;

	beforeEach(() => {
		vi.resetAllMocks();
		vi.spyOn(console, "error").mockImplementation(() => {});
		fake = createFakeMessagingServer();
		registerAdvancedSearchHandlers(fake.server, {
			advancedSearchApi: advancedSearchApi as unknown as AdvancedSearchApi,
			mpdClient: {} as MpdClient,
			workspaceSettingsRepository: {
				get: () =>
					create(WorkspaceSettingsSchema, {
						advancedSearch: { endpoint: "http://lainbow.server:8000" },
					}),
			},
		});
	});

	it("returns the encoded search response using the server-configured endpoint", async () => {
		advancedSearchApi.fetchStats.mockResolvedValue({});
		const msg = toBinary(
			AdvancedSearchRequestSchema,
			create(AdvancedSearchRequestSchema, {
				config: { endpoint: "http://client-supplied.example.com" },
				command: { case: "stats", value: {} },
			}),
		);

		const result = await fake.call(SOCKETIO_ADVANCED_SEARCH, msg);

		expect(advancedSearchApi.fetchStats).toHaveBeenCalledExactlyOnceWith(
			"http://lainbow.server:8000",
		);
		expect(
			fromBinary(AdvancedSearchResponseSchema, result as Uint8Array).command
				.case,
		).toBe("stats");
	});

	it("maps an undecodable request to an advanced search error response", async () => {
		const result = await fake.call(
			SOCKETIO_ADVANCED_SEARCH,
			new Uint8Array([0xff, 0xff, 0xff]),
		);

		expect(
			fromBinary(AdvancedSearchResponseSchema, result as Uint8Array).command
				.case,
		).toBe("error");
	});
});
