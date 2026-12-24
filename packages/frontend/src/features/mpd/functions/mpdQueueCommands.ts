import { create, toJsonString } from "@bufbuild/protobuf";
import {
	MpdRequestSchema,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

import type { MpdClient } from "../services/MpdClient";

export async function addUriAndPlay(
	uri: string,
	mpdClient: MpdClient,
	profile: MpdProfile,
): Promise<void> {
	const res = await mpdClient.command(
		create(MpdRequestSchema, {
			profile,
			command: {
				case: "addid",
				value: { uri },
			},
		}),
	);
	if (res.command.case !== "addid") {
		throw Error(
			`Invalid MPD response: ${toJsonString(MpdResponseSchema, res)}`,
		);
	}
	await mpdClient.command(
		create(MpdRequestSchema, {
			profile,
			command: {
				case: "play",
				value: {
					target: { case: "id", value: res.command.value.id },
				},
			},
		}),
	);
}
