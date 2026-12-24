import { create } from "@bufbuild/protobuf";
import { MpdRequestSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import { MpdProfileSchema } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";

import type { MpdClient } from "../../mpd";
import {
	checkPingedMpdVersion,
	checkProfileInput,
	createValidationResult,
} from "../functions/profileValidation";
import type { ProfileInput } from "../types/profileTypes";
import type { ValidationResult } from "../types/validationTypes";

export async function validateMpdProfile(
	mpdClient: MpdClient | undefined,
	existingProfileNames: string[],
	input: ProfileInput,
): Promise<ValidationResult> {
	if (mpdClient === undefined) {
		return createValidationResult(
			false,
			"MpdClient is not ready. Please make sure the background app is running.",
		);
	}

	const inputError = checkProfileInput(existingProfileNames, input);
	if (inputError !== undefined) {
		return inputError;
	}

	try {
		const res = await mpdClient.command(
			create(MpdRequestSchema, {
				profile: create(MpdProfileSchema, {
					name: input.name,
					host: input.host,
					port: input.port,
					password: input.password ?? "",
				}),
				command: {
					case: "ping",
					value: {},
				},
			}),
		);

		if (res.command.case !== "ping") {
			return createValidationResult(
				false,
				`Invalid MPD response: expected ping, got ${res.command.case ?? "undefined"}`,
			);
		}

		return checkPingedMpdVersion(res.command.value.version);
	} catch (err) {
		return createValidationResult(false, String(err));
	}
}
