import { create } from "@bufbuild/protobuf";
import { AdvancedSearchRequestSchema } from "@sola_mpd/shared/src/models/advanced_search_pb.js";
import type { AdvancedSearchClient } from "../services/AdvancedSearchClient";

export async function scanLibrary(
	client: AdvancedSearchClient,
	endpoint: string,
): Promise<void> {
	const req = create(AdvancedSearchRequestSchema, {
		config: {
			endpoint,
		},
		command: {
			case: "scanLibrary",
			value: {},
		},
	});
	await client.command(req);
	return;
}
