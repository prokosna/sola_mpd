import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import { SOCKETIO_RADIO_STATION_COMMAND } from "@sola_mpd/shared/src/const/socketio.js";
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
import type { RadioStationsChangeNotifier } from "../services/RadioStationsChangeNotifier.js";

type RadioStationHandlerDependencies = {
	radioStationRepository: ConfigRepository<RadioStations>;
	idGenerator: IdGenerator;
	configRepositories: Pick<ConfigRepositories, "mpdProfileState">;
	mpdClient: MpdClient;
	radioStationsChangeNotifier: RadioStationsChangeNotifier;
};

function executeMutation(
	command: Exclude<
		RadioStationRequest["command"],
		{ case: "list" | "play" | "enqueue" } | { case: undefined }
	>,
	deps: RadioStationHandlerDependencies,
): RadioStationsChange {
	const {
		radioStationRepository,
		radioStationsChangeNotifier: notifier,
		idGenerator,
	} = deps;
	switch (command.case) {
		case "add":
			return addRadioStationUseCase(
				radioStationRepository,
				notifier,
				idGenerator,
				command.value,
			);
		case "update":
			return updateRadioStationUseCase(
				radioStationRepository,
				notifier,
				command.value.id,
				command.value,
			);
		case "remove":
			return removeRadioStationUseCase(
				radioStationRepository,
				notifier,
				command.value.id,
			);
		case "move":
			return moveRadioStationUseCase(
				radioStationRepository,
				notifier,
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
	server.handle(SOCKETIO_RADIO_STATION_COMMAND, async (msg) => {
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
			if (command.case === "play" || command.case === "enqueue") {
				const playback =
					command.case === "play"
						? playRadioStationUseCase
						: enqueueRadioStationUseCase;
				const { station } = await playback({
					stationId: command.value.id,
					profileName: command.value.profileName,
					radioStationRepository: deps.radioStationRepository,
					radioStationsChangeNotifier: deps.radioStationsChangeNotifier,
					mpdProfileStateRepository: deps.configRepositories.mpdProfileState,
					mpdClient: deps.mpdClient,
				});
				return createStationBuffer(station);
			}

			const change = executeMutation(command, deps);
			if (!change.ok) {
				return createRadioStationErrorBuffer(change.message);
			}
			return createStationsBuffer(change.value);
		} catch (err) {
			console.error(err);
			return createRadioStationErrorBuffer(err);
		}
	});
}
