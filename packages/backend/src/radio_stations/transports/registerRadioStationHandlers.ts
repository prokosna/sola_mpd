import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import {
	SOCKETIO_RADIO_STATION_COMMAND,
	SOCKETIO_RADIO_STATIONS_CHANGED,
} from "@sola_mpd/shared/src/const/socketio.js";
import {
	type RadioStation,
	type RadioStationRequest,
	RadioStationRequestSchema,
	RadioStationResponseSchema,
	type RadioStations,
} from "@sola_mpd/shared/src/models/radio_station_pb.js";
import type {
	ConfigRepositories,
	ConfigRepository,
} from "../../configs/repositories/ConfigRepository.js";
import type { IdGenerator } from "../../lib/id_generator/IdGenerator.js";
import type { MessagingServer } from "../../lib/messaging/MessagingServer.js";
import type { MpdClient } from "../../mpd/services/MpdClient.js";
import { createRadioStationErrorBuffer } from "../../utils/errorBufferUtils.js";
import { addRadioStationUseCase } from "../application/addRadioStationUseCase.js";
import { enqueueRadioStationUseCase } from "../application/enqueueRadioStationUseCase.js";
import { listRadioStationsUseCase } from "../application/listRadioStationsUseCase.js";
import { moveRadioStationUseCase } from "../application/moveRadioStationUseCase.js";
import { playRadioStationUseCase } from "../application/playRadioStationUseCase.js";
import { removeRadioStationUseCase } from "../application/removeRadioStationUseCase.js";
import { updateRadioStationUseCase } from "../application/updateRadioStationUseCase.js";
import type { RadioStationsChange } from "../functions/radioStationsOperations.js";

type RadioStationHandlerDependencies = {
	radioStationRepository: ConfigRepository<RadioStations>;
	idGenerator: IdGenerator;
	configRepositories: Pick<ConfigRepositories, "mpdProfileState">;
	mpdClient: MpdClient;
};

function executeMutation(
	command: Exclude<
		RadioStationRequest["command"],
		{ case: "list" | "play" | "enqueue" } | { case: undefined }
	>,
	deps: RadioStationHandlerDependencies,
): RadioStationsChange {
	const { radioStationRepository, idGenerator } = deps;
	switch (command.case) {
		case "add":
			return addRadioStationUseCase(
				radioStationRepository,
				idGenerator,
				command.value,
			);
		case "update":
			return updateRadioStationUseCase(
				radioStationRepository,
				command.value.id,
				command.value,
			);
		case "remove":
			return removeRadioStationUseCase(
				radioStationRepository,
				command.value.id,
			);
		case "move":
			return moveRadioStationUseCase(
				radioStationRepository,
				command.value.id,
				command.value.toIndex,
			);
	}
}

const createStationsBuffer = (stations: RadioStations): Uint8Array =>
	toBinary(
		RadioStationResponseSchema,
		create(RadioStationResponseSchema, {
			result: { case: "stations", value: stations },
		}),
	);

const createStationBuffer = (station: RadioStation): Uint8Array =>
	toBinary(
		RadioStationResponseSchema,
		create(RadioStationResponseSchema, {
			result: { case: "station", value: station },
		}),
	);

export function registerRadioStationHandlers(
	server: MessagingServer,
	deps: RadioStationHandlerDependencies,
): void {
	server.handle(SOCKETIO_RADIO_STATION_COMMAND, async (msg, peer) => {
		try {
			const { command } = fromBinary(RadioStationRequestSchema, msg);
			if (command.case === undefined) {
				return createRadioStationErrorBuffer("Unsupported command");
			}
			if (command.case === "list") {
				return createStationsBuffer(
					listRadioStationsUseCase(deps.radioStationRepository),
				);
			}
			// Playback leaves the stored stations alone, so nothing is broadcast.
			if (command.case === "play" || command.case === "enqueue") {
				const playback =
					command.case === "play"
						? playRadioStationUseCase
						: enqueueRadioStationUseCase;
				const { station } = await playback({
					stationId: command.value.id,
					profileName: command.value.profileName,
					radioStationRepository: deps.radioStationRepository,
					mpdProfileStateRepository: deps.configRepositories.mpdProfileState,
					mpdClient: deps.mpdClient,
				});
				return createStationBuffer(station);
			}

			const change = executeMutation(command, deps);
			if (!change.ok) {
				return createRadioStationErrorBuffer(change.message);
			}

			try {
				server.broadcast(SOCKETIO_RADIO_STATIONS_CHANGED, new Uint8Array(0), {
					except: peer.id,
				});
			} catch (err) {
				// The change is already saved.
				console.error(err);
			}
			return createStationsBuffer(change.value);
		} catch (err) {
			console.error(err);
			return createRadioStationErrorBuffer(err);
		}
	});
}
