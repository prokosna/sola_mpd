import { create } from "@bufbuild/protobuf";
import { isPlaylistUrl } from "@sola_mpd/shared/src/functions/radioStation.js";
import { MpdRequestSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type {
	MpdProfile,
	MpdProfileState,
} from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type {
	RadioStation,
	RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import { findMpdProfile } from "../../mpd/functions/findMpdProfile.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { findRadioStation } from "../functions/findRadioStation.js";

export type RadioStationPlaybackInput = {
	stationId: string;
	profileName: string;
	radioStationRepository: ConfigRepository<RadioStations>;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	mpdClient: MpdClient;
};

/** Appends the station to the queue as exactly one entry. */
export async function enqueueRadioStationUseCase(
	input: RadioStationPlaybackInput,
): Promise<{ station: RadioStation; profile: MpdProfile; songId: string }> {
	const { stationId, profileName, mpdClient } = input;
	const station = findRadioStation(
		input.radioStationRepository.get(),
		stationId,
	);
	if (station === undefined) {
		throw new Error(`Radio station not found: ${stationId}`);
	}
	const profile = findMpdProfile(
		input.mpdProfileStateRepository.get(),
		profileName,
	);
	if (profile === undefined) {
		throw new Error(`Unknown MPD profile: ${profileName}`);
	}

	if (isPlaylistUrl(station.url)) {
		const songId = await mpdClient.appendFirstPlaylistEntry(
			profile,
			station.url,
		);
		if (songId === undefined) {
			throw new Error("The playlist has no playable entry");
		}
		return { station, profile, songId };
	}

	const response = await mpdClient.execute(
		create(MpdRequestSchema, {
			profile,
			command: { case: "addid", value: { uri: station.url } },
		}),
	);
	if (response.command.case !== "addid") {
		throw new Error(`Unexpected addid response: ${response.command.case}`);
	}
	return { station, profile, songId: response.command.value.id };
}
