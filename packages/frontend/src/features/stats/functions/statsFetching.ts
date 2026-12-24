import { create } from "@bufbuild/protobuf";
import type { MpdRequest } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdRequestSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

export function buildUpdateDatabaseCommand(profile: MpdProfile): MpdRequest {
	return create(MpdRequestSchema, {
		profile,
		command: {
			case: "update",
			value: {},
		},
	});
}
