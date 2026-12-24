import { create } from "@bufbuild/protobuf";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import {
	MpdCommand_Database_SearchWindowSchema,
	MpdRequestSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

/**
 * No `sort` is specified: sequential `window` calls form a non-overlapping
 * partition only because MPD's database-traversal order is deterministic.
 * Empty conditions become the `(base "")` tautology on the backend.
 */
export function buildAllSongsFastChunkRequest(
	profile: MpdProfile,
	offset: number,
	limit: number,
): MpdRequest {
	const window = create(MpdCommand_Database_SearchWindowSchema, {
		start: offset,
		end: offset + limit,
	});

	return create(MpdRequestSchema, {
		profile,
		command: {
			case: "search",
			value: {
				conditions: [],
				window,
			},
		},
	});
}
