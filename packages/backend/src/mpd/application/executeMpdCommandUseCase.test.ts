import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { describe, expect, it, vi } from "vitest";
import { executeMpdCommandUseCase } from "./executeMpdCommandUseCase.js";
import { createCommandRequest, createMpdClient } from "./testHelpers.js";

describe("executeMpdCommandUseCase", () => {
	it("returns the client response", async () => {
		const response = create(MpdResponseSchema, {
			command: {
				case: "ping",
				value: { version: "0.24.0" },
			},
		});
		const mpdClient = createMpdClient({
			execute: vi.fn().mockResolvedValue(response),
		});

		const request = createCommandRequest();

		const result = await executeMpdCommandUseCase(request, mpdClient);

		expect(mpdClient.execute).toHaveBeenCalledWith(request);
		expect(result).toBe(response);
	});

	it("propagates client errors", async () => {
		const expected = new Error("execute failed");
		const mpdClient = createMpdClient({
			execute: vi.fn().mockRejectedValue(expected),
		});

		await expect(
			executeMpdCommandUseCase(createCommandRequest(), mpdClient),
		).rejects.toThrow("execute failed");
	});
});
