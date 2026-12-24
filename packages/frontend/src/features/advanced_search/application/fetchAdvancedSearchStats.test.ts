import { create } from "@bufbuild/protobuf";
import {
	AdvancedSearchResponseSchema,
	AdvancedSearchStatsSchema,
} from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { AdvancedSearchClient } from "../services/AdvancedSearchClient";
import { fetchAdvancedSearchStats } from "./fetchAdvancedSearchStats";

function createMockClient(
	response: Awaited<ReturnType<AdvancedSearchClient["command"]>>,
): AdvancedSearchClient {
	return {
		command: vi.fn().mockResolvedValue(response),
	};
}

const endpoint = "http://localhost:8080";

describe("fetchAdvancedSearchStats", () => {
	it("should return stats on valid response", async () => {
		const stats = create(AdvancedSearchStatsSchema, {
			totalSongs: 100,
			songsWithMuq: 50,
		});
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: { case: "stats", value: { stats } },
			}),
		);

		const result = await fetchAdvancedSearchStats(client, endpoint);
		expect(result.totalSongs).toBe(100);
		expect(result.songsWithMuq).toBe(50);
	});

	it("should throw on invalid response type", async () => {
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: { case: undefined, value: undefined },
			}),
		);

		await expect(fetchAdvancedSearchStats(client, endpoint)).rejects.toThrow(
			"Invalid AdvancedSearch response",
		);
	});
});
