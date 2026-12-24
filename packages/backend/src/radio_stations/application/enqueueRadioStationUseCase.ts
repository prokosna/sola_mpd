import { create } from "@bufbuild/protobuf";
import { isPlaylistUrl } from "@sola_mpd/shared/src/functions/radioStation.js";
import { MpdRequestSchema } from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfileState } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type {
	RadioStation,
	RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type { ConfigRepository } from "../../configs/repositories/ConfigRepository.js";
import { findMpdProfile } from "../../mpd/functions/findMpdProfile.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { findRadioStation } from "../functions/findRadioStation.js";
import { recordResolvedStreamUrls } from "../functions/recordResolvedStreamUrls.js";
import { selectQueuedStation } from "../functions/selectQueuedStation.js";
import { selectStreamUrls } from "../functions/selectStreamUrls.js";
import type { RadioStationsChangeNotifier } from "../services/RadioStationsChangeNotifier.js";

export type RadioStationPlaybackInput = {
	stationId: string;
	profileName: string;
	radioStationRepository: ConfigRepository<RadioStations>;
	radioStationsChangeNotifier: RadioStationsChangeNotifier;
	mpdProfileStateRepository: ConfigRepository<MpdProfileState>;
	mpdClient: MpdClient;
};

/** Appends the station to the queue as exactly one entry. */
export async function enqueueRadioStationUseCase(
	input: RadioStationPlaybackInput,
): Promise<{ station: RadioStation; songId: string }> {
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

	let uri = station.url;
	if (isPlaylistUrl(station.url)) {
		const streamUrls = selectStreamUrls(
			await mpdClient.listPlaylistEntries(profile, station.url),
		);
		if (streamUrls.length === 0) {
			throw new Error("The playlist has no playable entry");
		}
		const recorded = recordResolvedStreamUrls(
			input.radioStationRepository.get(),
			stationId,
			station.url,
			streamUrls,
		);
		if (recorded !== "unchanged") {
			// Only names rows in the UI, so the station still plays if saving fails.
			try {
				input.radioStationRepository.update(recorded);
				input.radioStationsChangeNotifier.changed();
			} catch (err) {
				console.error(err);
			}
		}
		uri = streamUrls[0];
	}

	const response = await mpdClient.execute(
		create(MpdRequestSchema, {
			profile,
			command: { case: "addid", value: { uri } },
		}),
	);
	if (response.command.case !== "addid") {
		throw new Error(`Unexpected addid response: ${response.command.case}`);
	}
	return {
		station: selectQueuedStation(input.radioStationRepository.get(), station),
		songId: response.command.value.id,
	};
}
