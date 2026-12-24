import { create } from "@bufbuild/protobuf";
import { MpdResponseSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { MpdClient } from "../../mpd";
import { fetchPlayerVolume } from "./fetchPlayerVolume";

function createMockMpdClient(
	response: Awaited<ReturnType<MpdClient["command"]>>,
): MpdClient {
	return {
		command: vi.fn().mockResolvedValue(response),
		commandBulk: vi.fn(),
	};
}

const profile = create(MpdProfileSchema, {
	name: "test",
	host: "localhost",
	port: 6600,
});

describe("fetchPlayerVolume", () => {
	it("should return volume on valid response", async () => {
		const client = createMockMpdClient(
			create(MpdResponseSchema, {
				command: { case: "getvol", value: { vol: { volume: 75 } } },
			}),
		);

		const result = await fetchPlayerVolume(client, profile);
		expect(result?.volume).toBe(75);
	});

	it("should throw on invalid response type", async () => {
		const client = createMockMpdClient(
			create(MpdResponseSchema, {
				command: { case: undefined, value: undefined },
			}),
		);

		await expect(fetchPlayerVolume(client, profile)).rejects.toThrow(
			"Invalid MPD response",
		);
	});
});
