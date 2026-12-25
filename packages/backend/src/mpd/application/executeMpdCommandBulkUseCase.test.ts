import { create } from "@bufbuild/protobuf";
import {
	MpdRequestBulkSchema,
	MpdRequestSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { describe, expect, it, vi } from "vitest";
import { executeMpdCommandBulkUseCase } from "./executeMpdCommandBulkUseCase.js";
import { createMpdClient, createProfile } from "./testHelpers.js";

describe("executeMpdCommandBulkUseCase", () => {
	it("delegates bulk requests", async () => {
		const request = create(MpdRequestSchema, {
			profile: createProfile(),
			command: {
				case: "ping",
				value: {},
			},
		});
		const bulk = create(MpdRequestBulkSchema, { requests: [request] });
		const mpdClient = createMpdClient({
			executeBulk: vi.fn().mockResolvedValue(undefined),
		});

		await executeMpdCommandBulkUseCase(bulk, mpdClient);

		expect(mpdClient.executeBulk).toHaveBeenCalledTimes(1);
		expect(mpdClient.executeBulk).toHaveBeenCalledWith(
			expect.arrayContaining([
				expect.objectContaining({
					command: expect.objectContaining({ case: "ping" }),
				}),
			]),
		);
	});
});
