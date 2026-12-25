import { create, type MessageInitShape } from "@bufbuild/protobuf";
import {
	MpdRequestSchema,
	type MpdResponse,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";

export type MpdRequestCommand = MessageInitShape<
	typeof MpdRequestSchema
>["command"];

export class UnexpectedMpdResponseError extends Error {
	constructor(commandName: string) {
		super(`Unexpected response from MPD ${commandName}.`);
		this.name = "UnexpectedMpdResponseError";
	}
}

export async function executeMpdCommand(
	mpdClient: MpdClient,
	profile: MpdProfile,
	command: MpdRequestCommand,
): Promise<MpdResponse> {
	const request = create(MpdRequestSchema, { profile, command });
	return mpdClient.execute(request);
}
