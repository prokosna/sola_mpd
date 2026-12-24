import { create } from "@bufbuild/protobuf";
import { MpdRequestSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";
import { findMpdProfile } from "../../mpd/functions/findMpdProfile.js";
import {
	enqueueRadioStationUseCase,
	type RadioStationPlaybackInput,
} from "./enqueueRadioStationUseCase.js";

export async function playRadioStationUseCase(
	input: RadioStationPlaybackInput,
): Promise<{ station: RadioStation }> {
	// Resolved before appending, so nothing can fail on it afterwards.
	const profile = findMpdProfile(
		input.mpdProfileStateRepository.get(),
		input.profileName,
	);
	if (profile === undefined) {
		throw new Error(`Unknown MPD profile: ${input.profileName}`);
	}
	const { station, songId } = await enqueueRadioStationUseCase(input);
	await input.mpdClient.execute(
		create(MpdRequestSchema, {
			profile,
			command: {
				case: "play",
				value: { target: { case: "id", value: songId } },
			},
		}),
	);
	return { station };
}
