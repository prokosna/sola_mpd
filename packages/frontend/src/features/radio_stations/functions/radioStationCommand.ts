import { create, toJsonString } from "@bufbuild/protobuf";
import { isPlaylistUrl } from "@sola_mpd/shared/src/functions/radioStation.js";
import {
	MpdRequestSchema,
	MpdResponseSchema,
} from "@sola_mpd/shared/src/models/mpd/mpd_command_pb.js";
import type { MpdProfile } from "@sola_mpd/shared/src/models/mpd/mpd_profile_pb.js";
import type { RadioStation } from "@sola_mpd/shared/src/models/radio_station_pb.js";

import { addUriAndPlay, type MpdClient } from "../../mpd";

async function loadPlaylistUrl(
	mpdClient: MpdClient,
	profile: MpdProfile,
	url: string,
): Promise<void> {
	await mpdClient.command(
		create(MpdRequestSchema, {
			profile,
			command: { case: "load", value: { name: url } },
		}),
	);
}

export async function addRadioStationToQueue(
	mpdClient: MpdClient,
	profile: MpdProfile,
	station: RadioStation,
): Promise<void> {
	if (isPlaylistUrl(station.url)) {
		await loadPlaylistUrl(mpdClient, profile, station.url);
		return;
	}
	await mpdClient.command(
		create(MpdRequestSchema, {
			profile,
			command: { case: "add", value: { uri: station.url } },
		}),
	);
}

export async function playRadioStation(
	mpdClient: MpdClient,
	profile: MpdProfile,
	station: RadioStation,
): Promise<void> {
	if (!isPlaylistUrl(station.url)) {
		await addUriAndPlay(station.url, mpdClient, profile);
		return;
	}
	const res = await mpdClient.command(
		create(MpdRequestSchema, {
			profile,
			command: { case: "status", value: {} },
		}),
	);
	if (res.command.case !== "status" || res.command.value.status === undefined) {
		throw Error(
			`Invalid MPD response: ${toJsonString(MpdResponseSchema, res)}`,
		);
	}
	// The loaded entries are appended, so the first one lands at the old length.
	const position = res.command.value.status.playQueueLength;
	await loadPlaylistUrl(mpdClient, profile, station.url);
	await mpdClient.command(
		create(MpdRequestSchema, {
			profile,
			command: {
				case: "play",
				value: { target: { case: "pos", value: String(position) } },
			},
		}),
	);
}
