import { create } from "@bufbuild/protobuf";
import { AdvancedSearchResponseSchema } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import { describe, expect, it, vi } from "vitest";
import type { AdvancedSearchClient } from "../services/AdvancedSearchClient";
import { scanLibrary } from "./scanLibrary";

function createMockClient(
	response: Awaited<ReturnType<AdvancedSearchClient["command"]>>,
): AdvancedSearchClient {
	return {
		command: vi.fn().mockResolvedValue(response),
	};
}

const endpoint = "http://localhost:8080";

describe("scanLibrary", () => {
	it("should resolve on valid response", async () => {
		const client = createMockClient(
			create(AdvancedSearchResponseSchema, {
				command: { case: "scanLibrary", value: {} },
			}),
		);

		await expect(scanLibrary(client, endpoint)).resolves.toBeUndefined();
		expect(client.command).toHaveBeenCalledOnce();
	});

	it("should propagate client error", async () => {
		const client: AdvancedSearchClient = {
			command: vi.fn().mockRejectedValue(new Error("connection failed")),
		};

		await expect(scanLibrary(client, endpoint)).rejects.toThrow(
			"connection failed",
		);
	});
});
